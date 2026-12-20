
/* ---- 🔎 السيو + 🔗 الهيبرة + 📋 الملف النهائي من v2 (من غير شيت) ---- */
function eV2Kws_(q) { return (((q || {}).chr || {}).kws || []).map(function (k) { return String(k.w || '').trim(); }).filter(String); }
function eV2SeoRead_(C, body) {
  var o = {}; C.appSeoFields_().forEach(function (f, i) { var b = C.boxAfter_(body, f[0]); o[String(i + 1)] = b ? b.getText() : ''; }); return o;
}
/** ✍️ خانات كرستينا (fields = { 1..6: الكلام }) ← ملف السيو + 📏 التشيك ← v2 */
function eV2SeoWrite(sku, fields) {
  var path = 'v2_products/' + encodeURIComponent(sku), p = v2Doc_(path); eV2Guard_(p, sku); if (!(p.chr || {}).doc) throw new Error('ملف السيو لسه متعملش: ' + sku);
  var q = p.req ? v2Doc_('v2_requests/' + p.req) : null, C = LegacyChr(), id = p.chr.doc, F = C.appSeoFields_(), errs = [];
  Object.keys(fields || {}).forEach(function (k) {
    var n = Number(k), f = F[n - 1]; if (!f) return;
    var e = C.appSeoWrite_(id, [sku, n, f[1]], fields[k] == null ? '' : fields[k], null, 0); if (e) errs.push(f[0] + ': ' + e);
  });
  var doc = DocumentApp.openById(id), body = doc.getBody(), rows = C.seoChecks_(body, eV2Kws_(q));
  C.writeSeoChecks_(body, rows); doc.saveAndClose();
  var bad = rows.filter(function (r) { return !r[2]; }), ok = !bad.length, check = rows.map(function (r) { return r[1]; }).join('\n');
  var m = { 'chr.ok': ok, 'chr.check': check, engineAt: new Date().toISOString() };
  if (!p.chr.seo) m['chr.seo'] = eV2SeoRead_(C, DocumentApp.openById(id).getBody());   // أول مرة بس
  eMergeP_(path, m);
  return { ok: ok, bad: bad.length, badTxt: bad.map(function (r) { return String(r[1] || r[0] || '').replace(/^(⛔|❌|⚠️?|✖)\s*/, ''); }), errs: errs };
}
/** 📝 الوصف الجاهز من ملف عليا ← ملف «هيبري الكلمات هنا» عند كرستينا (زي pushDescToSeo_) */
function eV2DescToSeo(sku, force) {
  var path = 'v2_products/' + encodeURIComponent(sku), p = v2Doc_(path), C = LegacyChr(); eV2Guard_(p, sku);
  if (!(p.aly || {}).doc) return 'aliaa-no-doc';
  if (p.aly.status !== 'تم' && !force) return 'aliaa-not-done';   // زي القديم: الوصف بيروح لكرستينا لما عليا تخلص بس
  var outs = C.outputTables_(DocumentApp.openById(p.aly.doc).getBody()); if (!outs.length) return 'no-box';
  var cell = outs[outs.length - 1].getCell(0, 0), chr = p.chr || {}, id = chr.descDoc, doc, changed = false;
  var norm = function (t) { return String(t || '').replace(/\s+/g, ' ').trim(); };
  if (id) {
    doc = DocumentApp.openById(id);
    var same = norm(doc.getBody().getText()) === norm(cell.getText());
    if (same && !force) { doc.saveAndClose(); return 'same'; }
    changed = !same; doc.getBody().clear();
  } else {
    var nm = p.pname || p.name;
    doc = DocumentApp.create(sku + ' — ' + nm + ' — 📝 الوصف (هيبري الكلمات هنا)');
    DriveApp.getFileById(doc.getId()).moveTo(C.productFolder_(p.cat || C.categoryFromSku_(sku), sku + ' — ' + nm));
  }
  C.copyParas_(cell, doc.getBody()); doc.saveAndClose();
  chr.descDoc = doc.getId(); chr.descChanged = changed ? new Date().toISOString() : '';
  if (chr.doc) { try { var sd = DocumentApp.openById(chr.doc), bx = C.boxAfter_(sd.getBody(), C.DESC_KEY);
    if (bx) { bx.getCell(0, 0).editAsText().setText('✅ الوصف وصل في ملف لوحده — من التطبيق. هيبري الكلمات هناك.'); sd.saveAndClose(); } } catch (e) {} }
  var HL = C.hyperLinks_(chr.descDoc); chr.descText = HL.full; chr.links = HL.links.map(function (l) { return { s: l.s, e: l.e, w: l.w, u: l.u }; });
  eMergeP_(path, { 'chr.descDoc': chr.descDoc, 'chr.descChanged': chr.descChanged, 'chr.links': chr.links, 'chr.descText': chr.descText, engineAt: new Date().toISOString() });
  return changed ? 'updated' : 'ok';
}
/** 🔗 هيبرة (val زي ما التطبيق بيبعتها: «الكلمة = الرابط» أو JSON) */
function eV2Hyper(sku, val) {
  var path = 'v2_products/' + encodeURIComponent(sku), p = v2Doc_(path), C = LegacyChr(); eV2Guard_(p, sku); var chr = p.chr || {};
  if (!chr.descDoc) return 'الوصف لسه موصلش من عليا';
  var e = C.hyperApply_(chr.descDoc, val);
  var HL = C.hyperLinks_(chr.descDoc); chr.descText = HL.full; chr.links = HL.links.map(function (l) { return { s: l.s, e: l.e, w: l.w, u: l.u }; });
  eMergeP_(path, { 'chr.links': chr.links, 'chr.descText': chr.descText, 'chr.descChanged': '', engineAt: new Date().toISOString() });
  return e || '';
}
/** 📋 الملف النهائي — نفس buildFinal_ بالظبط بس البيانات من v2 */
function eV2BuildFinal(sku, force, dry) {
  var path = 'v2_products/' + encodeURIComponent(sku), p = v2Doc_(path), C = LegacyChr();
  if (!dry) eV2Guard_(p, sku); else if (!p) throw new Error('مش لاقي ' + sku);   // dry = نسخة مقارنة 🧪 (بتقرا بس، مبتلمسش ملفات المنتج)
  var chr = p.chr || {}, name = p.pname || p.name, cat = p.cat, BRAND = C.BRAND, boxAfter_ = C.boxAfter_;
  if (!chr.doc) return 'لسه مفيش ملف سيو للمنتج ده.';
  var seo = DocumentApp.openById(chr.doc).getBody();
  var descBody = chr.descDoc ? DocumentApp.openById(chr.descDoc).getBody() : null;
  if (!descBody) return '⚠️ لسه الوصف موصلش من عليا.';
  if (!(chr.links || []).length && !force) return '⛔ لازم لينك واحد على الأقل في الوصف قبل «تم النهائي».';
  if (!chr.ok && !force) return '⛔ تشيك السيو لسه مش ✅ كله.';
  if ((p.abd || {}).review !== 'موافق' && !force) return '⛔ لسه عبدالله ماوافقش على السيو.';
  var doc, finalId = dry ? '' : chr.finalDoc;
  if (dry) doc = DocumentApp.create('🧪 parity — ' + sku + ' — هتتمسح');
  else if (finalId) { doc = DocumentApp.openById(finalId); doc.getBody().clear(); try { C.fixFinalPlace_(finalId, sku, name, cat); } catch (err) {} }
  else {
    doc = DocumentApp.create(sku + ' — ' + name + ' — 📋 جاهز للرفع');
    DriveApp.getFileById(doc.getId()).moveTo(C.productFolder_(cat || C.categoryFromSku_(sku), sku + ' — ' + name));
  }
  if (!p.test && !dry) { try { C.shareFinal_(doc.getId()); } catch (err) {} }   // ✏️ أبو علي محرر (مش في التجارب)
  var body = doc.getBody();
  var head = function (txt, level) { var pp = body.appendParagraph(txt).setHeading(level).setLeftToRight(false); pp.editAsText().setForegroundColor(BRAND).setBold(true); return pp; };
  var note = function (txt) { return body.appendParagraph(txt).setLeftToRight(false).editAsText().setForegroundColor('#999999').setFontSize(9); };
  var box = function (text) { var t = body.appendTable([[text || ' ']]); t.setBorderColor('#d9cfc1'); t.getCell(0, 0).getChild(0).asParagraph().setLeftToRight(false); return t; };
  // الأوزان: المنتج نفسه + أي منتج weightOf = SKU ده
  var f2 = function (v) { return typeof v === 'number' ? v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : v; };   // زي عرض الشيت (1,150.00)
  var me = { sku: sku, name: name, weight: p.weight, cost: f2(p.cost), before: f2(p.before), after: f2(p.after), ship: p.ship };
  var subs = v2List_('v2_products').filter(function (x) { return x.weightOf === sku && x.sku !== sku; })
    .map(function (x) { return { sku: x.sku, name: x.pname || x.name, weight: x.weight, cost: f2(x.cost), before: f2(x.before), after: f2(x.after), ship: x.ship }; });
  var pr = Object.assign({}, me, { base: name, weights: [me].concat(subs) });
  var sec = function (txt, hint) { head(txt, DocumentApp.ParagraphHeading.HEADING2); if (hint) note(hint); };
  var seoBox = function (label, key) { head(label, DocumentApp.ParagraphHeading.HEADING3); var t = boxAfter_(seo, key); if (t) body.appendTable(t.copy()); else box('—'); };

  head('📋 ' + name + ' — جاهز للرفع على سلة', DocumentApp.ParagraphHeading.HEADING1);
  note('مترتب بنفس ترتيب صفحة المنتج في سلة من فوق لتحت. انسخ كل خانة وحطها في الخانة اللي بنفس الاسم. ⚠️ لو كرستينا علّمت ✔ «تم النهائي» تاني الملف ده بيتعمل من جديد وأي تعديل فيه بيتمسح.');
  var multi = pr.weights.length > 1;
  sec('1️⃣ بيانات المنتج', multi ? 'المنتج ده ليه ' + pr.weights.length + ' أوزان — الأسعار تحت في جدول الأوزان.' : '');
  var data = multi ? [['اسم المنتج', pr.base], ['شحن مجاني؟', pr.ship]] : [
    ['اسم المنتج', pr.name], ['السعر', pr.before], ['سعر التكلفة', pr.cost], ['السعر المخفض', pr.after],
    ['رمز التخزين (SKU)', sku], ['العنوان الفرعي (35 حرف بالكتير)', pr.weight], ['شحن مجاني؟', pr.ship]];
  var dt = body.appendTable(data.map(function (r) { return [r[0], String(r[1] == null || r[1] === '' ? '—' : r[1])]; }));
  dt.setBorderColor('#d9cfc1');
  for (var i = 0; i < dt.getNumRows(); i++) {
    var c0 = dt.getCell(i, 0), c1 = dt.getCell(i, 1);
    c0.setBackgroundColor('#f6f1ea').setWidth(170); c0.editAsText().setBold(true).setForegroundColor(BRAND);
    c0.getChild(0).asParagraph().setLeftToRight(false); c1.getChild(0).asParagraph().setLeftToRight(false);
  }
  if (multi) {
    sec('⚖️ الأوزان والأسعار ← خيارات المنتج (الوزن) في سلة', 'كل وزن = خيار لوحده بسعره ورمز تخزينه.');
    var rows = [['الوزن', 'السعر', 'السعر المخفض', 'سعر التكلفة', 'رمز التخزين (SKU)']]
      .concat(pr.weights.map(function (w) { return [w.weight, w.before, w.after, w.cost, w.sku].map(function (v) { return String(v == null || v === '' ? '—' : v); }); }));
    var wt = body.appendTable(rows); wt.setBorderColor('#d9cfc1');
    for (var a = 0; a < wt.getNumRows(); a++) for (var j = 0; j < wt.getRow(a).getNumCells(); j++) {
      var c = wt.getCell(a, j); c.getChild(0).asParagraph().setLeftToRight(false);
      if (a === 0) { c.setBackgroundColor(BRAND); c.editAsText().setBold(true).setForegroundColor('#ffffff'); }
      else if (rows[a][4] === String(sku)) c.setBackgroundColor('#f6f1ea');
    }
  }
  sec('2️⃣ الوصف', 'حدد كل اللي جوه الصندوق ← Ctrl+C ← الزقه في خانة الوصف في سلة (الألوان والأيقونات واللينكات بتتنقل معاه).');
  var dtb = body.appendTable([['']]); dtb.setBorderColor('#b08d57'); C.copyParas_(descBody, dtb.getCell(0, 0));
  sec('3️⃣ الوسوم', 'خانة "ادخل الوسوم هنا" — كل وسم لوحده واضغط إضافة.');
  var tags = boxAfter_(seo, 'Tags'); if (tags) body.appendTable(tags.copy()); else box('—');
  sec('4️⃣ تحسينات SEO');
  seoBox('عنوان صفحة المنتج (Page Title)', 'Page Title');
  seoBox('رابط صفحة المنتج (SEO Page URL)', 'SEO Page URL');
  seoBox('وصف صفحة المنتج (Page Description)', 'Page Description');
  sec('5️⃣ إضافي', 'Alt بيتكتب لكل صورة وإنت بترفعها • السكيما لو بتستخدمها.');
  seoBox('Alt الصور', 'Alt'); seoBox('السكيما (Schema)', 'Schema');
  doc.saveAndClose();
  if (dry) return doc.getId();
  chr.finalDoc = doc.getId(); chr.finalAt = new Date().toISOString();
  eMergeP_(path, { 'chr.finalDoc': chr.finalDoc, 'chr.finalAt': chr.finalAt, 'chr.final': true, 'chr.status': 'تم', engineAt: chr.finalAt });
  return 'ok';
}
/** 🧪 الدورة كاملة على Prf_901 بعد البوابات: نوتات + وصف ✅ + سيو ✅ + لينك + نهائي */
function eV2TestFull2() {
  var sku = 'Prf_901', path = 'v2_products/' + sku, t0 = Date.now(), out = {};
  eMergeP_(path, { 'notes.top': 'برغموت، هيل', 'notes.heart': 'ورد طائفي', 'notes.base': 'عود، مسك' });
  var p = v2Doc_(path), want = { 'الميزة': 'ثبات يدوم طوال اليوم', 'مناسب لـ (الجملة)': 'المجالس والمناسبات والهدايا', 'الضمان (الجملة)': 'ضمان الأصالة',
    '✍️ الجملة': '🧪 مخلط تجربة المحرك 100 مل عطر شرقي فاخر بلمسة عطر عود فاخر، ثبات يدوم طوال اليوم، يناسب المجالس والمناسبات والهدايا، مع ضمان الأصالة في كل عبوة نقدمها لك',
    'النوع': 'مخلط عطري', 'الثبات': 'عالي', 'الفوحان': 'قوي', 'المقدمة': 'برغموت، هيل', 'القلب': 'ورد طائفي', 'القاعدة': 'عود، مسك' };
  var f = {}; (p.aly.form || []).forEach(function (r) { if (r.type === 'كتابة' && want[r.key] != null && f[r.n] == null) f[r.n] = want[r.key]; });
  out.desc = eV2DescWrite(sku, f); out.t1 = Date.now() - t0;
  out.pushBlocked = eV2DescToSeo(sku);   // لازم يقول aliaa-not-done لو الحالة مش «تم»
  eMergeP_(path, { 'aly.status': 'تم' });
  out.push = eV2DescToSeo(sku, true); out.t2 = Date.now() - t0;
  out.seo = eV2SeoWrite(sku, { 1: '🧪 مخلط تجربة المحرك 100 مل عطر شرقي فاخر بلمسة عود', 6: '{"@context":"https://schema.org","@type":"Product","name":"🧪 مخلط تجربة المحرك 100 مل","sku":"Prf_901","brand":{"@type":"Brand","name":"أرض الأجداد"}}' });
  out.t3 = Date.now() - t0;
  out.fin = eV2BuildFinal(sku); out.t4 = Date.now() - t0;
  p = v2Doc_(path); out.aly = { ok: p.aly.ok, check: String(p.aly.check).slice(0, 400) }; out.chr = { ok: p.chr.ok, links: (p.chr.links || []).length, check: String(p.chr.check).slice(0, 400), finalAt: p.chr.finalAt };
  out.fieldsKept = !!p.aly.fields;
  Logger.log(JSON.stringify(out)); return out;
}
/** 🛡️ لازم يرفض منتج حقيقي */
function eV2TestGuard() { try { eV2SeoWrite('Dhn_001', { 1: 'x' }); Logger.log('❌ عدّى'); } catch (e) { Logger.log('✅ اترفض: ' + e.message); } }
function eV2TestSeo() {
  var sku = 'Prf_901', t0 = Date.now(), out = {};
  out.seo = eV2SeoWrite(sku, {
    1: '🧪 مخلط تجربة المحرك 100 مل عطر شرقي فاخر بلمسة عود من أرض الأجداد',
    2: 'test-engine-blend-100ml',
    3: '🧪 مخلط تجربة المحرك 100 مل عطر شرقي فاخر بلمسة عطر عود فاخر وثبات يدوم طوال اليوم يناسب المجالس والمناسبات والهدايا مع ضمان الأصالة من أرض الأجداد',
    4: 'عطر شرقي\nعطر عود فاخر\nمخلط عطري\nعطور رجالية\nعطور نسائية\nهدايا عطور',
    5: 'مخلط تجربة 100 مل\nعبوة مخلط عطري\nمخلط عطر شرقي\nهدية عطر فاخر\nمخلط بلمسة عود' });
  out.t1 = Date.now() - t0;
  out.push = eV2DescToSeo(sku); out.t2 = Date.now() - t0;
  out.hyper = eV2Hyper(sku, 'عطر شرقي = https://ajdad2030.com'); out.t3 = Date.now() - t0;
  out.fin = eV2BuildFinal(sku); out.t4 = Date.now() - t0;
  var p = v2Doc_('v2_products/' + sku); out.links = (p.chr.links || []).length; out.descDoc = p.chr.descDoc; out.finalDoc = p.chr.finalDoc; out.check = String(p.chr.check).slice(0, 600);
  Logger.log(JSON.stringify(out)); return out;
}
function eV2TestFinal3() {
  var sku = 'Prf_901', t0 = Date.now(), out = {};
  out.hyper = eV2Hyper(sku, 'عطر شرقي = https://ajdad2030.com'); out.t1 = Date.now() - t0;
  out.fin = eV2BuildFinal(sku); out.t2 = Date.now() - t0;
  var p = v2Doc_('v2_products/' + sku); out.links = (p.chr.links || []).length; out.finalDoc = p.chr.finalDoc; out.descDoc = p.chr.descDoc; out.alyDoc = p.aly.doc;
  Logger.log(JSON.stringify(out)); return out;
}

/** 🔍 مقارنة: الملف النهائي اللي المحرك بيعمله (نسخة 🧪) قدام الملف الحالي لمنتجات حقيقية — مبيلمسش ملفاتهم */
function eV2Parity(skus) {
  var all = v2List_('v2_products'), kids = {};
  all.forEach(function (x) { if (x.weightOf) kids[x.weightOf] = 1; });
  var ok = all.filter(function (x) { return (x.chr || {}).finalDoc && (x.chr || {}).descDoc && (x.chr || {}).doc; });
  if (!skus) { var multi = ok.filter(function (x) { return kids[x.sku]; })[0], single = ok.filter(function (x) { return !kids[x.sku] && !x.weightOf; })[0]; skus = [multi, single].filter(Boolean).map(function (x) { return x.sku; }); }
  var norm = function (t) { return String(t).split('\n').map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(String); };
  var out = { candidates: ok.length, multi: Object.keys(kids).length, res: [] };
  skus.forEach(function (sku) {
    var p = all.filter(function (x) { return x.sku === sku; })[0], id = eV2BuildFinal(sku, true, true);
    if (!/^[\w-]{20,}$/.test(String(id))) { out.res.push({ sku: sku, err: id }); return; }
    var a = norm(DocumentApp.openById(p.chr.finalDoc).getBody().getText()), b = norm(DocumentApp.openById(id).getBody().getText());
    var onlyOld = a.filter(function (l) { return b.indexOf(l) === -1; }), onlyNew = b.filter(function (l) { return a.indexOf(l) === -1; });
    out.res.push({ sku: sku, weights: !!kids[sku], lines: [a.length, b.length], same: a.length - onlyOld.length, onlyOld: onlyOld.slice(0, 12).map(function (l) { return l.slice(0, 120); }), onlyNew: onlyNew.slice(0, 12).map(function (l) { return l.slice(0, 120); }) });
    DriveApp.getFileById(id).setTrashed(true);
  });
  Logger.log(JSON.stringify(out)); return out;
}
function eV2ImportAndParity() { eV2Import(); var n = v2List_('v2_products').filter(function (x) { return (x.chr || {}).descDoc; }).length; Logger.log('descDoc: ' + n); return eV2Parity(); }

function eV2ParityBatch() {
  var by = {}; v2List_('v2_products').filter(function (x) { return (x.chr || {}).finalDoc && (x.chr || {}).descDoc; }).forEach(function (x) { var k = x.sku.split('_')[0]; (by[k] = by[k] || []).push(x.sku); });
  var skus = []; Object.keys(by).forEach(function (k) { skus = skus.concat(by[k].slice(0, 4)); });
  var r = eV2Parity(skus.slice(0, 14)), sum = r.res.map(function (x) { return x.sku + ' ' + (x.err || (x.same + '/' + x.lines[0] + (x.onlyOld.length ? ' OLD:' + x.onlyOld.join(' ¦ ') + ' NEW:' + x.onlyNew.join(' ¦ ') : ' ✅'))); });
  Logger.log(Object.keys(by).map(function (k) { return k + ':' + by[k].length; }).join(' ') + '\n' + sum.join('\n'));
}
