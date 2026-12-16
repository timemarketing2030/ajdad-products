
/* ---- 🗄️ v2: الشيتات باك أب — كل ليلة البيانات كلها بتتكتب في شيت واحد «🗄️ باك أب التطبيق (v2)» (5 تابات) ---- */
function eV2BackupSS_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('V2_BACKUP_SS'), ss = null;
  if (id) { try { ss = SpreadsheetApp.openById(id); if (DriveApp.getFileById(id).isTrashed()) ss = null; } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create('🗄️ باك أب التطبيق (v2) — بيتملى لوحده كل ليلة');
    var root = DriveApp.getFolderById(LegacyDocs().PRODUCTS_FOLDER_ID).getParents().next();
    var it = root.getFoldersByName('🗄️ باك أب التطبيق'), folder = it.hasNext() ? it.next() : root.createFolder('🗄️ باك أب التطبيق');
    DriveApp.getFileById(ss.getId()).moveTo(folder);
    props.setProperty('V2_BACKUP_SS', ss.getId());
  }
  return ss;
}
function eV2Tab_(ss, name, head, rows) {
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  sh.clearContents(); sh.setRightToLeft(true);
  var data = [head].concat(rows).map(function (r) { return head.map(function (_, i) { var v = r[i]; return v == null ? '' : (typeof v === 'object' ? JSON.stringify(v) : (typeof v === 'string' && v.length > 49000 ? v.slice(0, 49000) : v)); }); });
  sh.getRange(1, 1, data.length, head.length).setValues(data);
  sh.setFrozenRows(1); sh.getRange(1, 1, 1, head.length).setFontWeight('bold').setBackground('#efe6d8');
  return rows.length;
}
function eV2SheetBackup() {
  var t0 = Date.now(), ss = eV2BackupSS_(), Q = v2List_('v2_requests'), P = v2List_('v2_products'), d = function (id) { return id ? 'https://docs.google.com/document/d/' + id : ''; };
  Q.sort(function (a, b) { return String(a.code).localeCompare(String(b.code)); }); P.sort(function (a, b) { return String(a.sku).localeCompare(String(b.sku)); });
  var n = {};
  n.req = eV2Tab_(ss, 'الطلبات', ['كود الطلب', 'الاسم', 'القسم', 'ملاحظات', 'عبدالله', 'اقتراحات عبدالله', 'ملاحظات على الوصف', 'كرستينا', 'المنافسين', 'الكلمات المفتاحية', 'بنود لسه من غير SKU', 'تجربة؟'],
    Q.map(function (q) { var a = q.abd || {}, c = q.chr || {}; return [q.code, q.name, q.path, q.notes, a.status, (a.items || []).map(function (x) { return [x.o, x.l, x.n].join(' | '); }).join('\n'), a.noteDesc,
      c.status, (c.comps || []).join('\n'), (c.kws || []).map(function (k) { return [k.w, k.type, k.intent].filter(String).join(' — '); }).join('\n'), (q.items || []).map(function (x) { return x.name + ' (ناقص: ' + (x.missing || []).join('، ') + ')'; }).join('\n'), q.test ? 'نعم' : '']; }));
  n.prod = eV2Tab_(ss, 'المنتجات', ['SKU', 'كود الطلب', 'الاسم', 'الاسم النهائي', 'القسم', 'الوزن', 'التكلفة', 'قبل الخصم', 'بعد الخصم', 'شحن مجاني', 'الجنس', 'الافتتاحية', 'القلب', 'القاعدة', 'صافي الربح', '🚀', 'الاعتماد', 'ملاحظة الاعتماد',
    'حالة عليا', 'تشيك الوصف', 'حالة كرستينا', 'تشيك السيو', 'مراجعة عبدالله', 'ملاحظات عبدالله', 'تم النهائي', 'موجود على المتجر', 'لينك المتجر', 'القرار', 'عدد الصور', 'حالة الصور', 'ملف الوصف', 'ملف السيو', 'ملف الهيبرة', 'الملف النهائي', 'الفولدر', 'تجربة؟'],
    P.map(function (p) { var a = p.aly || {}, c = p.chr || {}, b = p.abd || {}, dn = p.din || {}, h = p.ahm || {}, nt = p.notes || {};
      return [p.sku, p.req, p.name, p.pname, p.cat, p.weight, p.cost, p.before, p.after, p.ship, p.gender, nt.top, nt.heart, nt.base, p.profit, p.stage ? 'نعم' : '', p.approve, p.approveNote,
        a.status, a.ok ? '✅' : (a.check ? '⛔' : ''), c.status, c.ok ? '✅' : (c.check ? '⛔' : ''), b.review, b.note, c.final ? 'نعم' : '', dn.exists, dn.link, dn.decision, h.count, h.status,
        d(a.doc), d(c.doc), d(c.descDoc), d(c.finalDoc), p.folder ? 'https://drive.google.com/drive/folders/' + p.folder : '', p.test ? 'نعم' : '']; }));
  var desc = []; P.forEach(function (p) { ((p.aly || {}).form || []).forEach(function (r) { if (r.type === 'كتابة') desc.push([p.sku, r.n, r.key, ((p.aly || {}).fields || {})[r.n] || '']); }); });
  n.desc = eV2Tab_(ss, 'الوصف (كلام عليا)', ['SKU', 'الصف', 'الخانة', 'الكلام'], desc);
  n.seo = eV2Tab_(ss, 'السيو (كلام كرستينا)', ['SKU', 'Page Title', 'SEO Page URL', 'Page Description', 'Tags', 'Alt', 'Schema', 'التشيك'],
    P.map(function (p) { var s = (p.chr || {}).seo || {}; return [p.sku, s['1'], s['2'], s['3'], s['4'], s['5'], s['6'], (p.chr || {}).check]; }));
  var links = []; P.forEach(function (p) { ((p.chr || {}).links || []).forEach(function (l) { links.push([p.sku, l.w, l.u]); }); });
  n.links = eV2Tab_(ss, 'اللينكات', ['SKU', 'الكلمة', 'اللينك'], links);
  var info = ss.getSheetByName('معلومات') || ss.insertSheet('معلومات', 0);
  info.clearContents(); info.setRightToLeft(true);
  info.getRange(1, 1, 3, 2).setValues([['آخر تحديث', Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm')], ['اللي فيه', n.req + ' طلب • ' + n.prod + ' منتج • ' + n.desc + ' خانة وصف • ' + n.links + ' لينك'], ['ملحوظة', 'نسخة للقراية بس — الأصل في التطبيق. بتتكتب من جديد كل ليلة.']]);
  var s1 = ss.getSheetByName('Sheet1') || ss.getSheetByName('الورقة1'); if (s1 && ss.getSheets().length > 1) ss.deleteSheet(s1);
  var out = { url: ss.getUrl(), n: n, sec: Math.round((Date.now() - t0) / 1000) };
  ePut_('board/v2_backup', { at: new Date().toISOString(), url: ss.getUrl(), msg: info.getRange(2, 2).getValue() });
  Logger.log(JSON.stringify(out)); return out;
}
function eV2InstallBackup() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'eV2SheetBackup') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('eV2SheetBackup').timeBased().atHour(4).nearMinute(15).everyDays(1).inTimezone('Africa/Cairo').create();
  Logger.log('✓ الباك أب كل ليلة ~4:15 الفجر بتوقيت القاهرة');
}
