
/* =====================================================================
 * 🔄 القلب — المرحلة 3 (16/12): الملفات من v2 بس (من غير ولا شيت)
 *  eV2MakeFiles(sku, kinds) ← فولدر المنتج + ملف الوصف (تمبليت القسم) + ملف السيو + فولدر pic
 *  البيانات من v2_products/{sku} و v2_requests/{req} — اللينكات بتتكتب في v2_products
 * ===================================================================== */
function v2Doc_(path) { return eGet_(path); }
/** بيانات التمبليتات ({{SKU}} {{NAME}} …) من v2 */
function eV2Data_(p, q) {
  q = q || {};
  var kws = ((q.chr || {}).kws || []).map(function (k) { return [k.w, k.type, k.intent].join(' — '); }).join('\n');
  var comps = ((q.chr || {}).comps || []).join('\n');
  var abd = ((q.abd || {}).items || []).map(function (x) { return '🔹 ' + (x.n || x.o) + ' ← ' + (x.o || '') + (x.l ? ' | ' + x.l : ''); }).join('\n');
  return {
    SKU: p.sku, NAME: p.pname || p.name || '', CATEGORY: p.cat || q.path || '',
    WEIGHT: p.weight || '', PRICE_BEFORE: p.before == null ? '' : String(p.before), PRICE_AFTER: p.after == null ? '' : String(p.after),
    SHIPPING: p.ship || '', ABD_NOTES: abd, KEYWORDS: kws, COMPETITORS: comps
  };
}
function eV2MakeFiles(sku, kinds) {
  kinds = kinds || ['desc', 'seo', 'pic'];
  var p = v2Doc_('v2_products/' + encodeURIComponent(sku)); if (!p) throw new Error('المنتج مش موجود في v2: ' + sku);
  var q = p.req ? v2Doc_('v2_requests/' + p.req) : null;
  var D = LegacyDocs(), data = eV2Data_(p, q);
  if (!data.NAME) throw new Error('المنتج من غير اسم');
  var folder = D.productFolder_(data.CATEGORY || 'بدون قسم', sku + ' — ' + data.NAME);
  var aly = p.aly || {}, chr = p.chr || {}, ahm = p.ahm || {}, out = { folder: folder.getId() };
  if (kinds.indexOf('desc') !== -1 && !aly.doc) {
    var cfgA = D.CONFIGS[E_ALY], tplD = D.templateFor_(cfgA, sku, data.CATEGORY);
    var cd = DriveApp.getFileById(tplD).makeCopy(sku + ' — ' + data.NAME + ' — ' + cfgA.label, folder);
    D.fillDoc_(cd.getId(), data);
    aly.doc = cd.getId(); aly.make = true; out.desc = aly.doc;
  }
  if (kinds.indexOf('seo') !== -1 && !chr.doc) {
    var cfgC = D.CONFIGS[E_CHR];
    var cs = DriveApp.getFileById(cfgC.template).makeCopy(sku + ' — ' + data.NAME + ' — ' + cfgC.label, folder);
    D.fillDoc_(cs.getId(), { SKU: sku, NAME: data.NAME, CATEGORY: data.CATEGORY, KEYWORDS: data.KEYWORDS, COMPETITORS: data.COMPETITORS });
    try { D.styleSeoDoc_(cs.getId(), data.COMPETITORS); } catch (err) { Logger.log('seo style: ' + err); }
    chr.doc = cs.getId(); chr.make = true; out.seo = chr.doc;
  }
  if (kinds.indexOf('pic') !== -1 && !ahm.folder) { ahm.folder = D.getOrCreate_(folder, 'pic').getId(); ahm.make = true; out.pic = ahm.folder; }
  eMerge_('v2_products/' + encodeURIComponent(sku), { folder: folder.getId(), aly: aly, chr: chr, ahm: ahm, engineAt: new Date().toISOString() });
  return out;
}

/** 🧪 منتج تجربة في v2 بس (مش في الشيتات ولا التطبيق الحالي) */
function eV2TestSeed() {
  var sku = 'Prf_901', req = 'REQ-901';
  ePut_('v2_requests/' + req, { test: true, code: req, name: '🧪 تجربة المحرك الجديد — هتتمسح', main: 'العطور', sub: 'عطور شرقية', sub2: '', path: 'العطور › عطور شرقية', notes: '',
    abd: { status: 'تم', items: [{ o: 'عطر تجربة 100 مل', l: 'https://example.com/v2', n: '🧪 مخلط تجربة المحرك 100 مل' }], noteDesc: '', noteSeo: '' },
    chr: { status: 'تم', comps: ['https://example.com/comp-a', 'https://example.com/comp-b'], kws: [{ w: 'عطر شرقي', type: 'رئيسية', intent: 'شرائية' }, { w: 'عطر عود فاخر', type: 'فرعية', intent: 'شرائية' }] }, items: [] });
  ePut_('v2_products/' + sku, { sku: sku, req: req, name: '🧪 مخلط تجربة المحرك 100 مل', pname: '🧪 مخلط تجربة المحرك 100 مل', cat: 'العطور › عطور شرقية',
    weight: '100 مل', cost: 50, before: 150, after: 120, ship: 'لا', gender: 'للجنسين', notes: { top: 'زعفران', heart: 'ورد وعود', base: 'مسك' }, profit: 28.68, stage: true,
    aly: {}, chr: {}, abd: {}, ahm: {}, din: {}, test: true });
  return sku;
}
function eV2TestRun() { var sku = eV2TestSeed(); var r = eV2MakeFiles(sku); Logger.log(JSON.stringify(r)); return r; }
