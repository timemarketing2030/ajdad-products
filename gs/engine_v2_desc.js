
/* ---- 📄 الوصف من v2: الفورم (بنود جدول «اكتبي هنا») + الكتابة في الملف + الصندوق الجاهز والتشيك ---- */
function eV2FormOf_(docId, sku, name) {
  var rows = LegacyDocs().appDocRows_(docId, sku, name), form = [], fields = {}, check = '';
  rows.forEach(function (r) {
    form.push({ n: r[1], key: r[2], hint: r[4], type: r[5] });
    if (r[5] === 'كتابة') fields[String(r[1])] = r[3];
    if (/^📏/.test(r[2])) check = r[3];
  });
  return { form: form, fields: fields, check: check };
}
/** الفورم من الملف ← v2 (أول مرة بعد ما الملف يتعمل، أو بعد أي تغيير في التمبليت) */
function eV2DescForm(sku) {
  var p = v2Doc_('v2_products/' + encodeURIComponent(sku)); if (!p || !(p.aly || {}).doc) throw new Error('ملف الوصف لسه متعملش: ' + sku);
  var f = eV2FormOf_(p.aly.doc, sku, p.pname || p.name), aly = p.aly;
  aly.form = f.form; aly.fields = f.fields; aly.check = f.check;
  eMerge_('v2_products/' + encodeURIComponent(sku), { aly: aly });
  return f.form.length;
}
/** ✍️ كلام عليا (fields = { رقم الصف: الكلام }) ← الملف + الصندوق الجاهز + التشيك ← v2 */
function eV2DescWrite(sku, fields) {
  var p = v2Doc_('v2_products/' + encodeURIComponent(sku)); if (!p || !(p.aly || {}).doc) throw new Error('ملف الوصف لسه متعملش: ' + sku);
  var q = p.req ? v2Doc_('v2_requests/' + p.req) : null, D = LegacyDocs(), id = p.aly.doc, data = eV2Data_(p, q);
  var doc = DocumentApp.openById(id), inp = D.inputTable_(doc.getBody()), n0 = 0;
  if (!inp) throw new Error('مش لاقي جدول «اكتبي هنا» في الملف');
  Object.keys(fields || {}).forEach(function (k) {
    var n = Number(k); if (!(n >= 1 && n < inp.getNumRows()) || inp.getRow(n).getNumCells() < 2) return;
    var key = inp.getRow(n).getCell(0).getText().trim(), cur = inp.getRow(n).getCell(1);
    if (/^🔒/.test(key) || /^🔒/.test(cur.getText().trim()) || /^(🔑|📏)/.test(key)) return;   // خانات مقفولة
    var val = String(fields[k] == null ? '' : fields[k]);
    if (cur.getText() === val) return;
    cur.setText(val);
    for (var c = 0; c < cur.getNumChildren(); c++) { var el = cur.getChild(c); if (el.getType() === DocumentApp.ElementType.PARAGRAPH) el.asParagraph().setLeftToRight(false); }
    if (val) cur.editAsText().setItalic(false).setForegroundColor('#000000');
    n0++;
  });
  doc.saveAndClose();
  var chk = D.buildOutput_(id, D.designTable_(D.CONFIGS[E_ALY], sku), data.KEYWORDS, {
    sku: sku, name: data.NAME, qty: data.WEIGHT, note: ((q || {}).abd || {}).noteDesc || '', noteAbu: p.abuNoteDesc || '',
    ref: { 'القسم': data.CATEGORY, 'الوزن / الكمية': data.WEIGHT, 'السعر قبل الخصم': data.PRICE_BEFORE, 'السعر على المتجر': data.PRICE_AFTER,
           'شحن مجاني': data.SHIPPING, 'اقتراحات عبدالله': data.ABD_NOTES, 'الكلمات المفتاحية': data.KEYWORDS, 'المنافسين': data.COMPETITORS } });
  var f = eV2FormOf_(id, sku, data.NAME), aly = p.aly;
  aly.form = f.form; aly.fields = f.fields; aly.check = f.check; aly.ok = !!(chk && chk.ok); aly.missing = (chk && chk.missing) || [];
  eMerge_('v2_products/' + encodeURIComponent(sku), { aly: aly, engineAt: new Date().toISOString() });
  return { written: n0, ok: aly.ok, missing: aly.missing, check: f.check };
}
function eV2TestDesc() {
  var sku = 'Prf_901'; eV2DescForm(sku);
  var p = v2Doc_('v2_products/' + sku), want = {
    'الميزة': 'ثبات يدوم طوال اليوم', 'مناسب لـ (الجملة)': 'المجالس والمناسبات والهدايا', 'الضمان (الجملة)': 'ضمان الأصالة',
    '✍️ الجملة': '🧪 مخلط تجربة المحرك 100 مل عطر شرقي فاخر بلمسة عطر عود فاخر، ثبات يدوم طوال اليوم، يناسب المجالس والمناسبات والهدايا، مع ضمان الأصالة في كل عبوة نقدمها لك',
    'النوع': 'مخلط عطري', 'الثبات': 'عالي', 'الفوحان': 'قوي' };
  var f = {}; (p.aly.form || []).forEach(function (r) { if (r.type === 'كتابة' && want[r.key] != null && f[r.n] == null) f[r.n] = want[r.key]; });
  var r = eV2DescWrite(sku, f); Logger.log(JSON.stringify(r).slice(0, 1500)); return r;
}
