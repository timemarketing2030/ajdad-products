
/** ✅ مقارنة v2 بملخص البوابة (board/products) — مصدر مستقل عن الاستيراد. التقرير في board/v2_check */
function v2List_(col) {
  var out = [], tok = '';
  do {
    var r = UrlFetchApp.fetch(E_BASE + col + '?pageSize=300' + (tok ? '&pageToken=' + tok : ''), { headers: eAuth_(), muteHttpExceptions: true });
    var j = JSON.parse(r.getContentText()); (j.documents || []).forEach(function (d) { var o = {}; Object.keys(d.fields || {}).forEach(function (k) { o[k] = eDec_(d.fields[k]); }); out.push(o); });
    tok = j.nextPageToken || '';
  } while (tok);
  return out;
}
function eV2Check() {
  var b = eGet_('board/products'), j = JSON.parse(b.json || '{}'), V = {}, R = {}, bad = [], ok = 0, n = 0;
  v2List_('v2_products').forEach(function (p) { V[p.sku] = p; });
  v2List_('v2_requests').forEach(function (r) { R[r.code] = r; });
  var num = function (x) { var v = parseFloat(String(x == null ? '' : x).replace(/[^\d.\-]/g, '')); return isNaN(v) ? '' : Math.round(v * 100) / 100; };
  var eq = function (sku, f, a, c) { n++; if (String(a == null ? '' : a).trim() === String(c == null ? '' : c).trim()) ok++; else bad.push(sku + ' ' + f + ': v2=«' + String(a).slice(0, 40) + '» ملخص=«' + String(c).slice(0, 40) + '»'); };
  var id = function (u) { return v2DocId_(u); };
  (j.products || []).forEach(function (s) {
    var p = V[s.sku]; if (!p) { bad.push(s.sku + ': مش موجود في v2'); return; }
    eq(s.sku, 'req', p.req, s.req); eq(s.sku, 'name', p.pname, s.name); eq(s.sku, 'cat', p.cat, s.cat); eq(s.sku, 'weight', p.weight, s.weight);
    eq(s.sku, 'cost', num(p.cost), num(s.cost)); eq(s.sku, 'before', num(p.before), num(s.before)); eq(s.sku, 'price', num(p.after), num(s.price));
    eq(s.sku, 'ship', p.ship, s.ship); eq(s.sku, 'profit', num(p.profit), num(s.profit));
    eq(s.sku, 'seoSt', p.chr.status, s.seoSt); eq(s.sku, 'review', p.abd.review, s.review); eq(s.sku, 'descSt', p.aly.status, s.descSt);
    eq(s.sku, 'exists', p.din.exists, s.exists); eq(s.sku, 'dinSt', p.din.status, s.dinSt); eq(s.sku, 'imgSt', p.ahm.status, s.imgSt); eq(s.sku, 'approve', p.approve, s.approve);
    var L = s.links || {};
    eq(s.sku, 'descDoc', p.aly.doc, id(L.descDoc)); eq(s.sku, 'seoDoc', p.chr.doc, id(L.seoDoc)); eq(s.sku, 'final', p.chr.finalDoc, id(L.final)); eq(s.sku, 'images', p.ahm.folder, id(L.images));
  });
  Object.keys(V).forEach(function (k) { if (!(j.products || []).some(function (s) { return s.sku === k; })) bad.push(k + ': في v2 ومش في الملخص'); });
  (j.requests || []).forEach(function (s) {
    var r = R[s.code]; if (!r) { bad.push(s.code + ': طلب مش موجود في v2'); return; }
    eq(s.code, 'name', r.name, s.name); eq(s.code, 'path', r.path, s.path);
  });
  var rep = { at: new Date().toISOString(), checked: n, ok: ok, bad: bad.length, products: Object.keys(V).length, requests: Object.keys(R).length, sumProducts: (j.products || []).length, sumRequests: (j.requests || []).length, list: bad.slice(0, 120).join('\n') };
  ePut_('board/v2_check', rep);
  Logger.log('✓ ' + ok + '/' + n + ' • مختلف ' + bad.length);
  return rep;
}
