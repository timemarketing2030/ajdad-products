/* ================= 🌸 النوتات تلقائي للمجموعات والمستوحى (19/12) =================
 *  طلب عطر/مخمرية/مجموعة «مستوحاة من X» ← لو فيه منتج تاني في السيستم مستوحى من نفس X ونوتاته مكتوبة، البند بياخد نفس النوتات لوحده.
 *  بيشتغل في eV2Promote_ (قبل ما يدور على الناقص) + board_v2/products (requests[].nh) عشان فورم «ضيف منتج» يتملى لوحده.
 */
var V2_NT_STOP = { 'مجموعة': 1, 'مجموعه': 1, 'مستوحاة': 1, 'مستوحاه': 1, 'مستوحى': 1, 'من': 1, 'عطر': 1, 'عطور': 1, 'مخمرية': 1, 'مخمريه': 1, 'مل': 1, 'هذي': 1, 'دي': 1, 'de': 1, 'the': 1, 'parfums': 1, 'parfum': 1, 'chanel': 1, 'dior': 1, 'yves': 1, 'saint': 1, 'laurent': 1, 'شانيل': 1, 'ديور': 1, 'lg': 1 };
function eV2NtTok_(s) {
  var out = {};
  String(s || '').toLowerCase().replace(/[\d]+/g, ' ').split(/[^a-z\u0600-\u06FF']+/).forEach(function (w) {
    w = w.replace(/^ال/, '').replace(/'/g, ''); if (w.length < 3 || V2_NT_STOP[w]) return;
    if (w === 'suvage' || w === 'sauvage' || w === 'savage' || w === 'savag') w = 'savage';   // نفس العطر بأكتر من كتابة
    if (w === 'mis' || w === 'miss') w = 'miss';
    out[w] = 1;
  });
  return out;
}
/** أحسن منتج مكتوب نوتاته ومستوحى من نفس العطر (بيقارن اسم الطلب باسم المنتج واسم طلبه) */
function eV2NotesMatch_(q, P, Q) {
  if (!/^(العطور|مخمريات)/.test(String(q.path || ''))) return null;
  var tq = eV2NtTok_(q.name), best = null, bs = 0, tie = false;
  P.forEach(function (p) {
    var n = p.notes || {}; if (!(n.top || n.heart || n.base) || p.req === q.code) return;
    var rq = (Q && Q[p.req]) || {}, tp = eV2NtTok_((p.pname || p.name || '') + ' ' + (rq.name || '')), sc = 0;
    Object.keys(tq).forEach(function (w) { if (tp[w]) sc++; });
    if (sc > bs) { bs = sc; best = p; tie = false; } else if (sc && sc === bs && best && JSON.stringify(best.notes) !== JSON.stringify(p.notes)) tie = true;
  });
  if (!best || !bs || tie) return null;
  return { top: best.notes.top || '', heart: best.notes.heart || '', base: best.notes.base || '', from: best.sku };
}
/** البند ناقص نوتات؟ ← من التلقائي (بيرجّع true لو اتملى) */
function eV2NotesFill_(q, x) {
  var n = x.notes || {}; if (n.top || n.heart || n.base) return false;
  var C = CacheService.getScriptCache(), k = 'V2NT:' + q.code, hit = C.get(k), h = null;
  if (hit) h = JSON.parse(hit); else { h = eV2NotesMatch_(q, v2List_('v2_products'), null) || {}; C.put(k, JSON.stringify(h), 600); }
  if (!h || !h.from) return false;
  x.notes = { top: h.top, heart: h.heart, base: h.base }; x.notesFrom = h.from; return true;
}
/** مرة واحدة: كل البنود المفتوحة في طلبات العطور ← نوتات تلقائي، واللي كان ناقصه النوتات بس يتعمله SKU */
function eV2NotesBackfill() {
  var P = v2List_('v2_products'), Q = {}; v2List_('v2_requests').forEach(function (q) { Q[q.code] = q; });
  var log = [];
  Object.keys(Q).forEach(function (code) {
    var q = Q[code], items = q.items || []; if (!items.length || !/^(العطور|مخمريات)/.test(String(q.path || ''))) return;
    var h = eV2NotesMatch_(q, P, Q); if (!h) { log.push(code + ' ✗ مفيش تطابق'); return; }
    var ch = false, retry = [];
    items.forEach(function (x) { var n = x.notes || {}; if (n.top || n.heart || n.base) return; x.notes = { top: h.top, heart: h.heart, base: h.base }; x.notesFrom = h.from; ch = true;
      if ((x.missing || []).length && x.missing.every(function (m) { return /🌸/.test(m); })) retry.push(x.id); });
    if (ch) eMergeP_('v2_requests/' + code, { items: items });
    retry.forEach(function (id) { var r = eV2Promote_(code, id); log.push(code + ' → ' + JSON.stringify(r)); });
    log.push(code + ' ← ' + h.from + (ch ? ' ✓' : ' (مفيش بنود ناقصة)'));
  });
  console.log(log.join('\n'));
  try { eV2MirrorsQuick({ req: 1, prod: 1 }); } catch (e) { console.log('mirrors: ' + e); }
}
