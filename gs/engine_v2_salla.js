/* ================= 🛒 الرفع على سلة من التطبيق (19/12) =================
 *  المفتاح: secrets/salla في Firestore (بيكتبه سكريبت لوحة الطلبات من webhook التثبيت — محدش بيشوفه)
 *  التطبيق (الأدمن بس): v2_edits tab='salla_up' value={skus:[…], neg:[…]} ← طابور (V2_SALLA_Q)
 *  eV2Tick: منتج أو اتنين كل مرة ← منتج ظاهر بالبيانات والوصف والسيو والصور من الملف النهائي وفولدر أحمد
 *  الحالة ← board_v2/salla_up {sku: {st: queued|run|done|error|exists, id, url, img, msg, miss, at}}
 *  19/12: بيترفع «ظاهر» (status=sale) على طول — قرار إسلام.
 */
var V2_SALLA_API = 'https://api.salla.dev/admin/v2/';
var V2_SALLA_CAT = { Oud_: 1335128715, Dhn_: 1114266038 };
var V2_SALLA_OUD = [[1, 5, 861209573], [6, 10, 2059571169], [11, 15, 645189091], [16, 20, 221389542], [21, 25, 686055648], [26, 30, 1595884007], [31, 34, 1420799714]];   // أنواع العود (قواعد add-oud-product-salla)
var V2_SALLA_BRAND = 1459590772;   // أرض الأجداد
function eV2SallaTok_() {
  var d = eGet_('secrets/salla'); if (!d || !d.json) throw new Error('مفيش مفتاح سلة');
  var a = JSON.parse(d.json); if (a.expires && a.expires * 1000 < Date.now()) throw new Error('مفتاح سلة خلص — محتاج يتجدد');
  return a.access_token;
}
function eV2Salla_(method, path, body, blob) {
  var o = { method: method, headers: { Authorization: 'Bearer ' + eV2SallaTok_(), Accept: 'application/json' }, muteHttpExceptions: true };
  if (blob) o.payload = blob; else if (body) { o.contentType = 'application/json'; o.payload = JSON.stringify(body); }
  var r = UrlFetchApp.fetch(V2_SALLA_API + path, o), c = r.getResponseCode(), j = {};
  try { j = JSON.parse(r.getContentText()); } catch (e) {}
  return { code: c, j: j, err: c >= 300 ? (j.error && (j.error.message + (j.error.fields ? ' ' + JSON.stringify(j.error.fields).slice(0, 300) : '')) || r.getContentText().slice(0, 300)) : '' };
}
function eV2SallaState_() { var d = eGet_('board_v2/salla_up'); try { return d && d.json ? JSON.parse(d.json) : {}; } catch (e) { return {}; } }
function eV2SallaPut_(S) { ePut_('board_v2/salla_up', { json: JSON.stringify(S), at: new Date().toISOString() }); }

/** من التطبيق: ضيف للطابور */
function eV2SallaEdit_(e, role) {
  if (role !== 'admin') return { ok: false, msg: 'الرفع على سلة لإسلام بس' };
  var v = {}; try { v = JSON.parse(e.value || '{}'); } catch (x) { return { ok: false, msg: 'الطلب مش مفهوم' }; }
  var skus = (v.skus || []).map(String).filter(function (s) { return /^[A-Za-z]+_\d+$/.test(s); }); if (!skus.length) return { ok: false, msg: 'مفيش منتجات' };
  var S = eV2SallaState_(), P = PropertiesService.getScriptProperties(), Q = JSON.parse(P.getProperty('V2_SALLA_Q') || '[]'), neg = v.neg || [];
  skus.forEach(function (s) {
    if (S[s] && /done|run/.test(S[s].st)) return;
    if (Q.some(function (q) { return q.sku === s; })) return;
    Q.push({ sku: s, neg: neg.indexOf(s) >= 0 ? 1 : 0, by: e.by }); S[s] = { st: 'queued', at: new Date().toISOString() };
  });
  P.setProperty('V2_SALLA_Q', JSON.stringify(Q)); eV2SallaPut_(S);
  return { ok: true, msg: '' };
}

/** eV2Tick: منتج أو اتنين */
function eV2SallaRun_() {
  var P = PropertiesService.getScriptProperties(), Q = JSON.parse(P.getProperty('V2_SALLA_Q') || '[]'); if (!Q.length) return 0;
  var t0 = Date.now(), n = 0;
  while (Q.length && Date.now() - t0 < 100000) {
    var q = Q.shift(); P.setProperty('V2_SALLA_Q', JSON.stringify(Q));
    var S = eV2SallaState_(); S[q.sku] = { st: 'run', at: new Date().toISOString() }; eV2SallaPut_(S);
    var r; try { r = eV2SallaUp_(q); } catch (err) { r = { st: 'error', msg: String(err.message || err).slice(0, 300) }; }
    r.at = new Date().toISOString(); S = eV2SallaState_(); S[q.sku] = r; eV2SallaPut_(S); n++;
  }
  return n;
}

/** منتج واحد ← سلة (مخفي) */
function eV2SallaUp_(q) {
  var sku = q.sku, p = v2Doc_('v2_products/' + encodeURIComponent(sku)); if (!p) return { st: 'error', msg: 'المنتج مش موجود في التطبيق' };
  // موجود قبل كده؟
  var ex = eV2Salla_('get', 'products/sku/' + encodeURIComponent(sku));
  if (ex.code === 200 && ex.j.data && ex.j.data.id) return { st: 'exists', id: ex.j.data.id, url: (ex.j.data.urls || {}).customer || '', msg: 'موجود على سلة أصلاً — ماعملتش منتج جديد' };
  if (!/معتمد/.test(String(p.approve || ''))) return { st: 'error', msg: 'أبو علي لسه ما اعتمدش' };
  if (p.descChanged) return { st: 'error', msg: '🔁 الوصف اتعدّل بعد الملف النهائي — مستني كرستينا تعلّم ✔ تاني' };
  var fid = (p.chr || {}).finalDoc; if (!fid) return { st: 'error', msg: 'مفيش ملف نهائي' };
  var r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + fid + '/export?mimeType=text%2Fhtml', { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return { st: 'error', msg: 'مقدرتش أقرا الملف النهائي (' + r.getResponseCode() + ')' };
  var x = eV2FinParse_(r.getContentText()), f = x.f || {};
  var num = function (s) { var m = String(s == null ? '' : s).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/,/g, '').match(/\d+(\.\d+)?/); return m ? Number(m[0]) : null; };
  var price = num(f.price), sale = num(f.sale), cost = num(f.cost);
  if (!price) return { st: 'error', msg: 'السعر مش موجود في الملف النهائي' };
  if (sale != null && sale >= price) sale = null;
  if (cost != null && (sale || price) < cost && !q.neg) return { st: 'error', msg: 'الربح بالسالب — مارفعتوش (علّم «ارفعه برضه» لو عايزه)' };
  var cat = eV2SallaCat_(sku, p.cat); if (!cat) return { st: 'error', msg: 'مش لاقي قسم «' + (p.cat || '') + '» على سلة' };
  var cats = [cat];
  if (/^Oud_/.test(sku)) { var on = Number(sku.split('_')[1]), ot = V2_SALLA_OUD.filter(function (r) { return on >= r[0] && on <= r[1]; })[0]; cats = [1550780995, ot ? ot[2] : 1335128715]; }   // [العود الأعلى، نوعه]
  var name = f.name || p.pname || p.name, w = String(name).match(/(\d+(?:\.\d+)?)\s*(كيلو|كجم|kg|جرام|جم|g|غرام)/i);
  var vat = function (v) { return Math.round(v / 1.15 * 100) / 100; };   // أسعار الملف شاملة الضريبة ← سلة بتضيف 15%
  var body = { name: name, price: vat(price), product_type: 'product', sku: sku, categories: cats, brand_id: V2_SALLA_BRAND, status: 'sale', unlimited_quantity: true, require_shipping: true,   // 19/12: إسلام — يترفع ظاهر على طول
    description: eV2SallaDesc_(x.desc || [], name), mahly_category_id: 814202285 };
  if (/^Oud_/.test(sku)) body.google_taxonomy_id = 1881351659;   // العطور المنزلية (زي Oud_026)
  if (sale) body.sale_price = vat(sale);
  if (cost != null) body.cost_price = cost;
  if (f.subtitle) body.subtitle = String(f.subtitle).slice(0, 35);
  if (f.title) body.metadata_title = f.title;
  if (f.mdesc) body.metadata_description = f.mdesc;
  if (f.url) body.metadata_url = String(f.url).trim();
  if (w) { body.weight = /كيلو|كجم|kg/i.test(w[2]) ? Number(w[1]) : Math.round(Number(w[1])) / 1000; body.weight_type = 'kg'; }   // الوزن بالكيلو (250 جرام ← 0.25)
  var free = /نعم|مجان/.test(String(f.ship || p.ship || '')); if (free) body.promotion_title = 'توصيل مجاني';
  var c = eV2Salla_('post', 'products', body);
  if (c.code >= 300 || !c.j.data) return { st: 'error', msg: 'سلة رفضت: ' + c.err };
  var id = c.j.data.id, out = { st: 'done', id: id, url: (c.j.data.urls || {}).customer || '', admin: (c.j.data.urls || {}).admin || '', miss: [] };
  // 📸 الصور من فولدر أحمد (أول صورة = الرئيسية) + Alt من الملف
  var alts = String(f.alt || '').split(/\n/).map(function (s) { return s.replace(/^\s*\d+[\.\-–)]\s*/, '').trim(); }).filter(String), up = 0;
  try {
    var fo = eV2PicFolder_(p), files = fo ? eV2ImgFiles_(fo) : [];
    files.slice(0, 10).forEach(function (fl, i) {
      var b = fl.f.getBlob(); if (b.getBytes().length > 8 * 1024 * 1024) return;
      var res = eV2Salla_('post', 'products/' + id + '/images', null, { photo: b, default: i === 0 ? '1' : '0', alt: alts[i] || name, sort: String(i + 1) });
      if (res.code < 300) { up++; if (i === 0 && res.j.data) out.img = res.j.data.image || res.j.data.url || ''; }
    });
    if (!files.length) out.miss.push('الصور (الفولدر فاضي)'); else if (up < Math.min(files.length, 10)) out.miss.push('صور ماترفعتش: ' + (Math.min(files.length, 10) - up));
  } catch (err) { out.miss.push('الصور: ' + String(err.message || err).slice(0, 80)); }
  out.imgs = up;
  // 🏷️ الوسوم من الملف النهائي ← أرقامها على سلة (ولو مش موجود يتعمل)
  if (f.tags) {
    var names = String(f.tags).split(/[،,\n]/).map(function (t) { return t.replace(/\s+/g, ' ').trim(); }).filter(String), ids = [], bad = [];
    names.forEach(function (tn) {
      try {
        var sr = eV2Salla_('get', 'products/tags?keyword=' + encodeURIComponent(tn)), hit = (sr.j.data || []).filter(function (t) { return String(t.name).trim() === tn; })[0];
        if (!hit) { var cr = eV2Salla_('post', 'products/tags', { name: tn }); hit = cr.j.data && cr.j.data.id ? cr.j.data : null; }
        if (hit) ids.push(hit.id); else bad.push(tn);
      } catch (err) { bad.push(tn); }
    });
    if (ids.length) { var tu = eV2Salla_('put', 'products/' + id, { tags: ids }); if (tu.code >= 300) bad = names; }
    out.tags = ids.length;
    if (bad.length) out.miss.push('وسوم ماتضافتش (ضيفها بإيدك): ' + bad.join('، '));
  }
  var ab = p.abd || {}; if (/مطلوب|تعديل/.test(String(ab.review || '')) && (ab.note || '')) out.miss.push('ملاحظة عبدالله على السيو: ' + String(ab.note).slice(0, 200));
  if (free) out.miss.push('شحن مجاني: ضيفه في قاعدة الشحن المجاني رقم 2 من لوحة سلة (العنوان «توصيل مجاني» اتحط)');
  // ✔ السعر بعد الضريبة = سعر الملف؟
  try { var g = eV2Salla_('get', 'products/' + id), tp = g.j.data && (g.j.data.taxed_price || (g.j.data.price && g.j.data.price.amount)); if (tp && Math.abs(Number(tp) - price) > 0.05) out.miss.push('⚠️ السعر على سلة ' + tp + ' والملف ' + price); } catch (err) {}
  return out;
}
function eV2SallaCat_(sku, cat) {
  var pre = (String(sku).match(/^[A-Za-z]+_/) || [''])[0]; if (V2_SALLA_CAT[pre]) return V2_SALLA_CAT[pre];
  var segs = String(cat || '').split('›').map(function (s) { return s.trim(); }).filter(String); if (!segs.length) return 0;
  var C = CacheService.getScriptCache(), k = 'SCAT:' + segs.join('|'), hit = C.get(k); if (hit) return Number(hit);
  for (var i = segs.length - 1; i >= 0; i--) {
    var r = eV2Salla_('get', 'categories?keyword=' + encodeURIComponent(segs[i]) + '&per_page=50');
    var L = (r.j.data || []), all = [];
    var walk = function (a) { a.forEach(function (c) { all.push(c); walk(c.sub_categories || c.children || []); }); }; walk(L);
    var m = all.filter(function (c) { return String(c.name).trim() === segs[i]; })[0];
    if (m) { C.put(k, String(m.id), 21600); return m.id; }
  }
  return 0;
}
/** فقرات الملف النهائي ← نفس تنسيق Oud_026 (الإطار والألوان والجدول والختم) */
var V2_SD = { box: 'direction: rtl; text-align: right; border: 1.5px solid #8b7355; border-radius: 10px; padding: 18px; background: #ffffff', h2: 'color: #3d2e1f; font-size: 22px; margin: 0 0 10px', p: 'color: #1f1f1f; font-size: 16px; line-height: 1.9; margin: 0 0 14px', h3: 'color: #b08d57; font-size: 18px; margin: 18px 0 10px', tb: 'width: 100%; border-collapse: collapse; font-size: 15px', th: 'background: #f6f1ea; border: 1px solid #d9cfc1; padding: 8px; color: #5a4e42; font-weight: bold', td: 'border: 1px solid #d9cfc1; padding: 8px', ul: 'line-height: 2; font-size: 15px; margin: 0', g: 'background: #f6f1ea; padding: 10px 12px; font-size: 15px; margin: 0', st: 'color: #b45309', a: 'color: #1155cc; text-decoration: underline', end: 'text-align: center; color: #b08d57; margin: 18px 0 0; font-weight: bold; border-top: 1px dashed #d9cfc1' };
var V2_SD_SEC = [[/مواصفات/, '🪵', 'spec'], [/مناسب/, '🎯', 'ul', '✅ '], [/الضمان/, '🛡️', 'box'], [/مميزات/, '✨', 'ul', '🌿 '], [/طريقة/, '🔥', 'ol']];
function eV2SallaDesc_(D, name) {
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
  var lk = function (d, t) { (d.l || []).forEach(function (l) { if (l.w && l.u && t.indexOf(esc(l.w)) >= 0) t = t.replace(esc(l.w), '<a href="' + encodeURI(decodeURI(l.u)) + '" style="' + V2_SD.a + '">' + esc(l.w) + '</a>'); }); return t; };
  var S = [], cur = { k: 'lead', items: [] };
  D.forEach(function (d) {
    var raw = String(d.t || '').trim(); if (!raw || /^━+$/.test(raw) || /منتجات أصلية 100%/.test(raw)) return;
    var bare = raw.replace(/^[^\u0600-\u06FFA-Za-z]+/, '').trim(), sec = raw.length < 40 && !/^[•\-–]/.test(raw) ? V2_SD_SEC.filter(function (x) { return x[0].test(bare); })[0] : null;
    if (sec) { S.push(cur); cur = { k: sec[2], icon: sec[1], pre: sec[3] || '', title: bare, items: [] }; return; }
    cur.items.push({ d: d, t: raw.replace(/^[•\-–]\s*/, '') });
  });
  S.push(cur);
  var h = '<div style="' + V2_SD.box + '"><h2 style="' + V2_SD.h2 + '">' + esc(name) + '</h2>';
  S.forEach(function (c) {
    if (!c.items.length) return;
    if (c.k !== 'lead') h += '<h3 style="' + V2_SD.h3 + '">' + c.icon + ' ' + esc(c.title) + '</h3>';
    if (c.k === 'lead') c.items.forEach(function (it) { h += '<p style="' + V2_SD.p + '">' + lk(it.d, esc(it.t)) + '</p>'; });
    else if (c.k === 'spec') {
      h += '<table style="' + V2_SD.tb + '"><tbody>';
      c.items.forEach(function (it, i) { var m = it.t.match(/^([^:：]{1,30})[:：]\s*(.*)$/); h += m ? '<tr><td style="' + V2_SD.th + (i ? '' : '; width: 35%') + '">' + esc(m[1].trim()) + '</td><td style="' + V2_SD.td + '">' + lk(it.d, esc(m[2].trim())) + '</td></tr>' : '<tr><td colspan="2" style="' + V2_SD.td + '">' + lk(it.d, esc(it.t)) + '</td></tr>'; });
      h += '</tbody></table>';
    }
    else if (c.k === 'box') c.items.forEach(function (it) { h += '<p style="' + V2_SD.g + '">' + lk(it.d, esc(it.t)) + '</p>'; });
    else { var tg = c.k === 'ol' ? 'ol' : 'ul'; h += '<' + tg + ' style="' + V2_SD.ul + '">' + c.items.map(function (it) { return '<li>' + c.pre + lk(it.d, esc(it.t)) + '</li>'; }).join('') + '</' + tg + '>'; }
  });
  return h + '<p style="' + V2_SD.end + '">━━ أرض الأجداد — منتجات أصلية 100% ━━</p></div>';
}
/** معاينة الوصف من غير رفع: board_v2/salla_prev */
function eV2SallaPreview() {
  var sku = 'Dhn_002', p = v2Doc_('v2_products/' + sku), fid = p.chr.finalDoc;
  var r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + fid + '/export?mimeType=text%2Fhtml', { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } });
  var x = eV2FinParse_(r.getContentText());
  ePut_('board_v2/salla_prev', { html: eV2SallaDesc_(x.desc, x.f.name || p.pname), tags: String(x.f.tags || ''), at: new Date().toISOString() });
  console.log('ok ' + JSON.stringify(x.f).slice(0, 400));
}
