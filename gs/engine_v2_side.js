
/* =====================================================================
 * 🔔 v2: الحاجات اللي كانت على البوابة القديمة (17/12)
 *  👁 معاينة الوصف/السيو/الملف النهائي/الصور جوه التطبيق (tab='view') ← thumbs/view_* و thumbs/gal_*
 *  ↕️ ترتيب الصور (view kind=order) ← الصور بتتسمّى 1، 2، 3…
 *  ⬆️ رفع الصور من التطبيق (uploads/upchunks) ← فولدر pic بتاع المنتج من البيانات الجديدة
 *  📲 إشعارات «جالك شغل جديد» لما شغل حد يزيد في شاشته + ملخص الصبح لأبو علي
 *  🕓 سجل المنتج (board/log) من تعديلات النظام الجديد
 *  ⚙️ قاعدة التسعير (abu_rule) ← v2_config/profit والربح بيتحسب من جديد لكل المنتجات
 *  (الملاحظات وتوكنات الموبايل لسه على البوابة القديمة — شغالين من غير الشيتات)
 * ===================================================================== */
var V2_APP_URL = 'https://timemarketing2030.github.io/ajdad-products/';

/* ---------- 👥 الفريق ---------- */
function eV2Members_() {
  var c = CacheService.getScriptCache(), hit = c.get('V2MEM'); if (hit) return JSON.parse(hit);
  var M = v2ListIds_('members').map(function (m) { return { email: String(m._id).toLowerCase(), role: m.role || '', name: m.name || '' }; });
  c.put('V2MEM', JSON.stringify(M), 600); return M;
}
function eV2Emails_(roles) { return eV2Members_().filter(function (m) { return roles.indexOf(m.role) !== -1; }).map(function (m) { return m.email; }); }
function eV2Name_(email) { var m = eV2Members_().filter(function (x) { return x.email === String(email || '').toLowerCase(); })[0]; return m ? (m.name || m.email.split('@')[0]) : String(email || '').split('@')[0]; }

/** بحث في Firestore (حقل = قيمة) */
function eV2Query_(col, field, val, limit) {
  var q = { structuredQuery: { from: [{ collectionId: col }], where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: { stringValue: String(val) } } }, limit: limit || 50 } };
  var r = UrlFetchApp.fetch(E_BASE.replace(/\/documents\/$/, '/documents:runQuery'), { method: 'post', contentType: 'application/json', payload: JSON.stringify(q), headers: eAuth_(), muteHttpExceptions: true });
  if (r.getResponseCode() >= 300) throw new Error('query ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 150));
  return JSON.parse(r.getContentText()).filter(function (x) { return x.document; }).map(function (x) {
    var d = x.document, o = { _id: d.name.split('/').pop() }; Object.keys(d.fields || {}).forEach(function (k) { o[k] = eDec_(d.fields[k]); }); return o;
  });
}

/* ---------- 👁 المعاينات ---------- */
function eV2ViewClean_(h) {
  var b = (h.match(/<body[^>]*>([\s\S]*)<\/body>/i) || [, h])[1];
  b = b.replace(/<(script|style|head)[\s\S]*?<\/\1>/gi, '').replace(/<img[^>]*>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
  b = b.replace(/<a\b[^>]*href="([^"]*)"[^>]*>/gi, function (m, u) {
    var q = String(u).replace(/&amp;/g, '&').match(/[?&]q=([^&]+)/), real = q && /google\.com\/url/.test(u) ? decodeURIComponent(q[1]) : u;
    return /^https?:/i.test(real) ? '<a href="' + real.replace(/"/g, '&quot;') + '" target="_blank" rel="noopener">' : '<a>';
  });
  b = b.replace(/<(\/?)(p|h[1-6]|ul|ol|li|table|tbody|thead|tr|td|th|b|strong|i|em|br|hr|a)\b(?![^>]*href)[^>]*>/gi, '<$1$2>');
  b = b.replace(/<(?!\/?(p|h[1-6]|ul|ol|li|table|tbody|thead|tr|td|th|b|strong|i|em|br|hr|a)\b)[^>]*>/gi, '');
  return b.replace(/<p>\s*<\/p>/g, '').replace(/\n{3,}/g, '\n\n').slice(0, 450000);
}
function eV2PicFolder_(p) { return (p.ahm || {}).folder || p.folder || ''; }
function eV2ImgFiles_(folderId) {
  var out = [], walk = function (f, d) {
    var it = f.getFiles(); while (it.hasNext()) { var x = it.next(); if (/^image\//.test(x.getMimeType())) out.push({ id: x.getId(), name: x.getName(), f: x }); }
    if (d > 0) { var s = f.getFolders(); while (s.hasNext()) walk(s.next(), d - 1); }
  };
  walk(DriveApp.getFolderById(folderId), 2);
  return out.sort(function (a, b) { return a.name.localeCompare(b.name, 'en', { numeric: true }); });   // صورة 1 هي الرئيسية
}
function eV2Gallery_(p) {
  var fid = eV2PicFolder_(p); if (!fid) return 'مفيش فولدر صور للمنتج لسه';
  var files = eV2ImgFiles_(fid), tok = ScriptApp.getOAuthToken(), imgs = [], size = 0;
  files.slice(0, 16).forEach(function (f) {
    if (size > 650000) return;
    try {
      var r = UrlFetchApp.fetch('https://drive.google.com/thumbnail?id=' + f.id + '&sz=w360', { headers: { Authorization: 'Bearer ' + tok }, muteHttpExceptions: true });
      if (r.getResponseCode() !== 200 || !/^image\//.test(String(r.getHeaders()['Content-Type'] || ''))) return;
      var b64 = Utilities.base64Encode(r.getBlob().getBytes()); if (b64.length > 160000) return;
      size += b64.length; imgs.push({ id: f.id, n: f.name, src: 'data:' + (r.getBlob().getContentType() || 'image/jpeg') + ';base64,' + b64 });
    } catch (err) {}
  });
  ePut_('thumbs/' + encodeURIComponent('gal_' + p.sku), { sku: 'gal:' + p.sku, gal: JSON.stringify(imgs), n: files.length, folder: fid, at: new Date().toISOString() });
  eV2Thumb_(p.sku, files, tok);
  return '';
}
/** tab='view' ← {sku, kind: desc|seo|final|imgs|order, ids?} */
function eV2View_(e) {
  var v = {}; try { v = JSON.parse(e.value || '{}'); } catch (err) { return { ok: false, msg: 'بيانات بايظة' }; }
  if (!eV2RoleOf_(e.by)) return { ok: false, msg: 'مش من الفريق' };
  var p = v2Doc_('v2_products/' + encodeURIComponent(v.sku || '')); if (!p) return { ok: false, msg: 'المنتج مش موجود' };
  if (v.kind === 'imgs') { var g = eV2Gallery_(p); return { ok: !g, msg: g }; }
  if (v.kind === 'order') {
    if (['designer', 'abuali', 'admin'].indexOf(eV2RoleOf_(e.by)) === -1) return { ok: false, msg: 'ترتيب الصور لأحمد وأبو علي' };
    var fid = eV2PicFolder_(p); if (!fid) return { ok: false, msg: 'مفيش فولدر صور' };
    var have = {}; eV2ImgFiles_(fid).forEach(function (f) { have[f.id] = f.f; });
    (v.ids || []).forEach(function (id, i) { var f = have[id]; if (!f) return; var ext = (f.getName().match(/\.[a-z0-9]{2,5}$/i) || ['.jpg'])[0]; f.setName((i + 1) + ext); });
    eV2Gallery_(p); return { ok: true, msg: '' };
  }
  var c = p.chr || {}, id = { desc: (p.aly || {}).doc, seo: c.doc, final: c.finalDoc }[v.kind];
  if (!id) return { ok: false, msg: 'الملف لسه متعملش' };
  var r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + id + '/export?mimeType=text%2Fhtml', { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return { ok: false, msg: 'مقدرتش أفتح الملف (' + r.getResponseCode() + ')' };
  var ts = ''; try { ts = DriveApp.getFileById(id).getLastUpdated().toISOString(); } catch (err) {}
  ePut_('thumbs/view_' + encodeURIComponent(p.sku + '_' + v.kind), { sku: 'view:' + p.sku, kind: v.kind, html: eV2ViewClean_(r.getContentText('UTF-8')), at: new Date().toISOString(), edited: ts });
  return { ok: true, msg: '' };
}

/* ---------- ⬆️ رفع الصور ---------- */
function eV2Uploads_() {
  var ups = eV2Query_('uploads', 'status', 'pending', 4); if (!ups.length) return 0;
  ups.forEach(function (u) {
    var st = 'done', msg = '';
    try {
      var p = v2Doc_('v2_products/' + encodeURIComponent(String(u.sku || '').trim()));
      if (!p) throw new Error('المنتج مش موجود');
      var fid = eV2PicFolder_(p); if (!fid) throw new Error('فولدر الصور لسه متعملش للمنتج ده');
      var ch = eV2Query_('upchunks', 'up', u.uid, 40);
      if (ch.length < Number(u.chunks)) { if (Date.now() - Date.parse(u.at || 0) < 3 * 60e3) return; throw new Error('الصورة موصلتش كاملة — ارفعها تاني'); }
      ch.sort(function (a, b) { return a.i - b.i; });
      var name = String(u.name || 'image').replace(/[\\\/:*?"<>|]/g, '-').slice(0, 120);
      DriveApp.getFolderById(fid).createFile(Utilities.newBlob(Utilities.base64Decode(ch.map(function (c) { return c.data; }).join('')), u.type || 'image/jpeg', name));
      ch.forEach(function (c) { try { eDel_('upchunks/' + c._id); } catch (err) {} });
      try { eV2Gallery_(p); } catch (err) {}
    } catch (err) { st = 'error'; msg = String(err.message || err).slice(0, 200); }
    eMergeP_('uploads/' + u._id, { status: st, msg: msg });
  });
  return ups.length;
}

/* ---------- 📲 الإشعارات ---------- */
function eV2Night_() { var h = Number(Utilities.formatDate(new Date(), 'Asia/Riyadh', 'H')); return h < 8 || h >= 23; }
/** توكنات الموبايل من تسجيلات التطبيق (tab='push' في edits) — آخر توكن لكل جهاز */
function eV2PushTok_() {
  var c = CacheService.getScriptCache(), hit = c.get('V2TOK'); if (hit) return JSON.parse(hit);
  var T = {}, dead = JSON.parse(PropertiesService.getScriptProperties().getProperty('V2_TOK_DEAD') || '{}');
  eV2Query_('edits', 'tab', 'push', 500).sort(function (a, b) { return a.at < b.at ? -1 : 1; }).forEach(function (e) {
    try { var v = JSON.parse(e.value || '{}'); if (v.token && !dead[v.token]) T[v.token] = String(e.by || '').toLowerCase(); } catch (err) {}
  });
  var R = JSON.parse(PropertiesService.getScriptProperties().getProperty('V2_PUSH_TOK') || '{}'); Object.keys(R).forEach(function (k) { if (!dead[k]) T[k] = R[k]; });   // المسجّلين على المحرك الجديد
  c.put('V2TOK', JSON.stringify(T), 900); return T;
}
function eV2PushTo_(emails, title, body, tag) {
  var T = eV2PushTok_(), sent = 0, P = PropertiesService.getScriptProperties(), dead = JSON.parse(P.getProperty('V2_TOK_DEAD') || '{}'), nd = 0;
  Object.keys(T).forEach(function (tok) {
    if (emails.indexOf(T[tok]) === -1) return;
    var r = UrlFetchApp.fetch('https://fcm.googleapis.com/v1/projects/' + E_PROJECT + '/messages:send', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
      payload: JSON.stringify({ message: { token: tok, notification: { title: title, body: body }, webpush: { notification: { icon: V2_APP_URL + 'icon.svg', tag: tag || 'ajdad', renotify: true, dir: 'rtl', lang: 'ar' }, fcm_options: { link: V2_APP_URL } } } })
    });
    if (r.getResponseCode() === 200) sent++;
    else if (r.getResponseCode() === 404 || /UNREGISTERED|INVALID_ARGUMENT/.test(r.getContentText())) { dead[tok] = 1; nd++; }
  });
  if (nd) { P.setProperty('V2_TOK_DEAD', JSON.stringify(dead)); CacheService.getScriptCache().remove('V2TOK'); }
  return sent;
}
/** عدد الحاجات اللي «دورك» عليها في الشاشة */
function eV2PushCount_(t) {
  var i = (t.head || []).findIndex(function (h) { return /دورك|المطلوب منك/.test(h); }); if (i < 0) return 0;
  return (t.rows || []).filter(function (r) { var v = String(Array.isArray(r.c[i]) ? r.c[i][0] : (r.c[i] == null ? '' : r.c[i])).trim(); return v && /دورك|^[①②🆕⚠✏🔁🔗🏪]/.test(v) && !/⏳|✔|خلص|مستني/.test(v); }).length;
}
/** بعد كتابة شاشة: لو الشغل زاد ← «📥 جالك شغل جديد» لأصحابها */
function eV2PushCheck_(key, t) {
  try {
    if (!t || !t.roles || !t.roles.length || /_doc$|^draft$/.test(key)) return;
    var P = PropertiesService.getScriptProperties(), C = JSON.parse(P.getProperty('V2_PUSH_CNT') || '{}'), n = eV2PushCount_(t), old = C[key];
    C[key] = n; P.setProperty('V2_PUSH_CNT', JSON.stringify(C));
    if (old == null || n <= old || eV2Night_()) return;
    var add = n - old;
    eV2PushTo_(eV2Emails_(t.roles), '📥 جالك شغل جديد', (add === 1 ? 'حاجة جديدة' : add + ' حاجات جديدة') + ' في «' + (t.title || key) + '» — عليك ' + n + ' دلوقتي', 'tab-' + key);
  } catch (err) { Logger.log('push ' + key + ': ' + err); }
}
/** ☀️ ملخص الصبح لأبو علي (من البيانات الجديدة) */
function eV2PushMorning() {
  var t = eGet_('tabs_v2/abu_price'), price = t ? JSON.parse(t.json) : {}, b = eGet_('board_v2/products'), reqs = b ? (JSON.parse(b.json).requests || []) : [];
  var i = (price.head || []).findIndex(function (h) { return /المطلوب منك/.test(h); }), a = 0, p = 0;
  (price.rows || []).forEach(function (r) { var v = String(Array.isArray(r.c[i]) ? r.c[i][0] : (r.c[i] || '')).trim(); if (/^②/.test(v)) a++; else if (v && !/⏳|✔|خلص|✅/.test(v)) p++; });
  var turn = reqs.filter(function (r) { return /دورك/.test(r.stage || ''); }).length;
  if (!a && !p && !turn) return 'nothing';
  var parts = []; if (a) parts.push('✅ ' + a + ' للاعتماد'); if (p + turn) parts.push('💰 ' + (p + turn) + ' للتسعير');
  return eV2PushTo_(eV2Emails_(['abuali']), '☀️ صباح الخير يا أبو علي', 'عندك اليوم: ' + parts.join(' • '), 'morning');
}
function eV2InstallMorning() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'eV2PushMorning') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('eV2PushMorning').timeBased().atHour(9).nearMinute(5).everyDays(1).inTimezone('Asia/Riyadh').create();
}

/* ---------- 🕓 السجل ---------- */
var V2_LOG_TABS = { abu_price: '💰 التسعير', abu_reqs: '📥 الطلبات', abu_final: '📋 الملف النهائي', abu_rule: '⚙️ قاعدة التسعير', abd_reqs: '💡 اقتراحات عبدالله', abd_seo: '👀 مراجعة السيو', chr_reqs: '🏁 المنافسين والكلمات', chr_seo: '🔎 السيو', chr_doc: '🔎 ملف السيو', aly_prod: '✍️ الوصف', aly_doc: '✍️ ملف الوصف', ahm_prod: '📸 الصور', din_prod: '🛒 المتجر', note: '📝 ملاحظة' };
function eV2Log_(items) {
  items = items.filter(function (x) { return V2_LOG_TABS[x.e.tab]; }); if (!items.length) return;
  var B = {}; try { var d = eGet_('board/log'); B = d ? JSON.parse(d.json) : {}; } catch (err) {}
  var L = B.items || [];
  items.forEach(function (x) {
    var e = x.e, sku = '', v = String(e.value || ''), j = null;
    try { var s = JSON.parse(e.sig || '[]'); sku = (s.filter(function (z) { return /^[A-Za-z]+_\d+$/.test(z); })[0]) || (s.filter(function (z) { return /^REQ-/.test(z); })[0]) || ''; } catch (err) {}
    if (/^\{/.test(v)) { try { j = JSON.parse(v); } catch (err) {} }
    if (!sku && j) sku = j.sku || j.code || '';
    if (!sku && x.r && x.r.sku) sku = x.r.sku;
    if (!sku) return;
    L.push({ id: e._id, sku: sku, by: eV2Name_(e.by), at: e.at, tab: V2_LOG_TABS[e.tab], what: j ? (e.tab === 'note' ? '«' + String(j.text || '').slice(0, 80) + '»' : e.tab === 'abu_final' ? 'عدّل في الملف النهائي' : e.tab === 'abu_price' ? 'منتج جديد' : e.tab === 'abu_reqs' ? 'طلب جديد' : 'اقتراحات') : v.slice(0, 80), ok: !!x.r.ok });
  });
  ePut_('board/log', { json: JSON.stringify({ items: L.slice(-1500) }), updated: new Date().toISOString() });
}

/* ---------- ⚙️ قاعدة التسعير ---------- */
function eV2RuleKey_(label) { return /الشحن/.test(label) ? 'ship' : /عمولة/.test(label) ? 'pay' : /التسويق/.test(label) ? 'mkt' : ''; }
function eV2RuleTab_() {
  var t = eV2Tpl_('abu_rule'); if (!t) return 0;
  var full = eGet_('tabs/abu_rule'); full = full ? JSON.parse(full.json) : t;   // الصفوف كلها (التاب صغير)
  var c = eV2Cfg_().profit, seen = {};
  var rows = (full.rows || []).map(function (r) {
    var k = eV2RuleKey_(String(r.c[0] || '')), x = { r: r.r, c: r.c.slice(), s: r.s || '', h: r.h || 0 };
    if (k && !seen[k] && String(Array.isArray(r.c[1]) ? r.c[1][0] : r.c[1]).trim() !== '' && !/صافي الربح/.test(String(r.c[0]))) {
      seen[k] = 1; x.c[1] = k === 'ship' ? (Number(c.ship) || 0).toFixed(2) + ' ر.س' : ((Number(c[k]) || 0) * 100).toFixed(1) + '%'; x.x = { k: 'rule', f: k };
    }
    return x;
  });
  return eV2Put_('abu_rule', t, rows);
}
function eV2RuleEdit_(e, role) {
  if (role !== 'abuali' && role !== 'admin') return { ok: false, msg: 'القاعدة لأبو علي بس' };
  var M = eV2MirrorRow_('abu_rule', e.row); if (!M || !M.r.x || M.r.x.k !== 'rule') return { ok: false, msg: 'الخانة دي مقفولة' };
  var f = M.r.x.f, n = parseFloat(String(e.value).replace(/[^\d.]/g, '')); if (isNaN(n) || n < 0) return { ok: false, msg: 'اكتب رقم' };
  var cur = v2Doc_('v2_config/profit') || {}, val = f === 'ship' ? n : n / 100; if (f !== 'ship' && n > 100) return { ok: false, msg: 'النسبة لازم تبقى أقل من 100%' };
  cur[f] = val; eMergeP_('v2_config/profit', (function () { var o = {}; o[f] = val; return o; })());
  eV2Cfg_.c = null;
  v2List_('v2_products').forEach(function (p) {   // الربح يتحسب من جديد لكل المنتجات
    var pr = eV2ProfitOf_(p); if (pr != null && pr !== p.profit) eMergeP_('v2_products/' + encodeURIComponent(p.sku), { profit: pr });
  });
  eV2RuleTab_();
  return { ok: true, msg: '', touched: 'all' };
}
/** شاشات «جانبية» لازم تبقى موجودة في tabs_v2 عشان الصلاحيات (الفريق كله يطلب معاينة) */
function eV2SideDocs_() {
  var roles = eV2Members_().map(function (m) { return m.role; }).filter(function (r, i, a) { return r && a.indexOf(r) === i; }).sort();
  [['view', roles], ['note_ack', roles], ['push', roles], ['note', V2_NOTE_SENDERS]].forEach(function (x) {
    var d = eGet_('tabs_v2/' + x[0]); if (!d || (d.roles || []).join() !== x[1].join()) ePut_('tabs_v2/' + x[0], { json: JSON.stringify({ key: x[0], roles: x[1], head: [], rows: [] }), roles: x[1], updated: new Date().toISOString() });
  });
}

/* ---------- 📝 الملاحظات (رجّع شغل) + 📲 تسجيل موبايلات الإشعارات — من البوابة القديمة ---------- */
var V2_NOTE_SENDERS = ['admin', 'abuali', 'owner'];
function eV2Note_(e) {
  var role = eV2RoleOf_(e.by); if (!role) return { ok: false, msg: 'مش من الفريق' };
  var email = String(e.by || '').toLowerCase(), name = eV2Name_(email);
  var v = {}; try { v = JSON.parse(e.value || '{}'); } catch (err) { return { ok: false, msg: 'بيانات بايظة' }; }
  if (e.tab === 'push') {
    if (!v.token) return { ok: false, msg: 'مفيش توكن' };
    var P = PropertiesService.getScriptProperties(), T = JSON.parse(P.getProperty('V2_PUSH_TOK') || '{}');
    T[v.token] = email; P.setProperty('V2_PUSH_TOK', JSON.stringify(T)); CacheService.getScriptCache().remove('V2TOK');
    var by = {}; Object.keys(T).forEach(function (k) { var r = eV2RoleOf_(T[k]); if (r) by[r] = (by[r] || 0) + 1; });
    ePut_('board/push', { json: JSON.stringify(by), updated: new Date().toISOString() });
    return { ok: true, msg: '' };
  }
  var B = {}; try { var d = eGet_('board/notes'); B = d ? JSON.parse(d.json) : {}; } catch (err) {}
  var N = B.items || [], now = new Date().toISOString(), push = null;
  if (e.tab === 'note') {
    if (V2_NOTE_SENDERS.indexOf(role) === -1) return { ok: false, msg: 'الملاحظات من إسلام وأبو علي وأبو فهد بس' };
    var to = (v.to || []).filter(function (r) { return /^[a-z]+$/.test(r) && r !== role; }), text = String(v.text || '').trim().slice(0, 1500);
    if (!to.length || !text) return { ok: false, msg: 'اختار مين واكتب الملاحظة' };
    if (!N.some(function (x) { return x.id === e._id; })) {
      N.push({ id: e._id, sku: String(v.sku || ''), name: String(v.name || '').slice(0, 120), to: to, text: text, from: name, fromRole: role, fromEmail: email, at: e.at || now, seen: {}, done: {} });
      push = [eV2Emails_(to), '📝 ملاحظة من ' + name, (v.name ? v.name + ': ' : '') + text.slice(0, 140), 'note-' + e._id];
    }
  } else {   // note_ack
    var n = N.filter(function (x) { return x.id === v.id; })[0]; if (!n) return { ok: false, msg: 'الملاحظة مش موجودة' };
    if (v.act === 'close') { if (email !== n.fromEmail && role !== 'admin') return { ok: false, msg: 'اللي بعتها بس يقفلها' }; n.closed = now; }
    else {
      if (n.to.indexOf(role) === -1) return { ok: true, msg: '' };   // حد بيشوف بعين حد تاني
      n.seen = n.seen || {}; n.done = n.done || {}; if (!n.seen[role]) n.seen[role] = now;
      if (v.act === 'done' && !n.done[role]) { n.done[role] = now; push = [[n.fromEmail], '✅ ' + name + ' خلّص ملاحظتك', (n.name ? n.name + ': ' : '') + n.text.slice(0, 120), 'note-done-' + n.id]; }
    }
  }
  var cut = Date.now() - 14 * 864e5;
  N = N.filter(function (x) { var all = x.to.every(function (r) { return x.done && x.done[r]; }), t = x.closed || (all ? x.to.map(function (r) { return x.done[r]; }).sort().pop() : ''); return !t || Date.parse(t) > cut; }).slice(-200);
  ePut_('board/notes', { json: JSON.stringify({ items: N }), updated: now });
  if (push) { try { eV2PushTo_(push[0], push[1], push[2], push[3]); } catch (err) { Logger.log('note push: ' + err); } }
  return { ok: true, msg: '' };
}

/* ---------- 📋 المتابعة (draft) — من البيانات الجديدة. أعمدة الفيديو + الماركة/التصنيفات بتتاخد من الشيت القديم لحد ما الفيديو يدخل ---------- */
function eV2DraftTab_(PL, Q) {
  var t = eV2Tpl_('draft'); if (!t) return 0;
  var old = eGet_('tabs/draft'), O = {}, byCat = {};
  try { (JSON.parse(old.json).rows || []).forEach(function (r) { var s = String(r.c[0] || ''); if (s) { O[s] = r; byCat[String(r.c[2] || '')] = r; } }); } catch (e) {}
  var H = t.head, col = function (re) { return H.findIndex(function (h) { return re.test(h); }); };
  var KEEP = [/فيديوهات المنتج/, /الفيديوهات واقفة/, /الفيديوهات المعتمدة/, /عدد الصور/, /الماركة/, /تصنيف جوجل/, /تصنيف محلي/].map(col).filter(function (i) { return i >= 0; });
  var st = eV2Style_(t, /^[A-Z][a-z]{2,3}_\d{3}$/), lk = function (u) { return u ? [u, u] : ''; }, r0 = 3;
  var rows = PL.filter(function (p) { return !p.test; }).map(function (p) {
    var a = p.aly || {}, c = p.chr || {}, b = p.abd || {}, d = p.din || {}, h = p.ahm || {}, q = Q[p.req] || {}, o = O[p.sku] || byCat[p.cat] || null, x = [];
    var kw = ((q.chr || {}).kws || []).map(function (k) { return [k.w, k.type || '', k.intent || ''].join(' — '); }).join('\n');
    var V = {
      'SKU': p.sku, 'اسم المنتج': p.pname || p.name, 'القسم': p.cat, 'الوزن / الحجم': eV2Txt_(p.weight), 'التكلفة': eV2Fix2_(p.cost), 'السعر قبل الخصم': eV2Fix2_(p.before), 'السعر على المتجر': eV2Fix2_(p.after),
      'شحن مجاني': eV2Txt_(p.ship), 'صافي الربح': eV2Fix2_(p.profit), 'الكلمات المفتاحية': kw,
      'لينك ملف السيو': lk(c.doc ? 'https://docs.google.com/document/d/' + c.doc + '/edit' : ''), 'حالة السيو': c.final ? 'تم' : eV2Txt_(c.status), 'مراجعة عبدالله': eV2Txt_(b.review),
      'لينك ملف الوصف': lk(a.doc ? 'https://docs.google.com/document/d/' + a.doc + '/edit' : ''), 'حالة الوصف': eV2Txt_(a.status),
      'موجود؟': eV2Txt_(d.exists), 'رابط المنتج': lk(d.link || ''), 'التقييم': eV2Txt_(d.rating), 'القرار': eV2Txt_(d.decision || (p.legacy || {}).decision || ''), 'حالة دينا': eV2Txt_(d.status),
      'لينك الصور': lk((h.folder || p.folder) ? 'https://drive.google.com/drive/folders/' + (h.folder || p.folder) : ''), 'حالة الصور': eV2Txt_(h.status),
      'الاعتماد النهائي': eV2Txt_(p.approve), 'ملاحظات أبو علي': eV2Txt_(p.approveNote), 'جاهز للاعتماد؟': eV2TeamDone_(p) ? '✅ جاهز' : '⏳ لسه', 'المنتج واقف فين؟': eV2Where_(p),
      '📋 ملف الصفحة الجاهز': lk(c.finalDoc ? 'https://docs.google.com/open?id=' + c.finalDoc : ''), '⚖️ الوزن الأساسي': eV2Txt_(p.weightOf)
    };
    H.forEach(function (hd, i) { x[i] = V[hd] != null ? V[hd] : ''; });
    KEEP.forEach(function (i) { if (o && (O[p.sku] || /الماركة|تصنيف/.test(H[i]))) x[i] = o.c[i] == null ? '' : o.c[i]; });   // الفيديو بتاع نفس المنتج بس — الماركة/التصنيف ممكن من منتج في نفس القسم
    return { r: r0++, c: x, s: (O[p.sku] || {}).s || st || '', h: 0 };
  });
  return eV2Put_('draft', t, rows);
}

/* ---------- 📸 عدّاد الصور على كروت أحمد (thumbs/<sku>: n + صورة صغيرة) — بدل viewsWarm بتاع البورتال القديم ---------- */
function eV2Thumb_(sku, files, tok) {
  var img = '';
  if (files.length) try {
    var r = UrlFetchApp.fetch('https://drive.google.com/thumbnail?id=' + files[0].id + '&sz=w200', { headers: { Authorization: 'Bearer ' + (tok || ScriptApp.getOAuthToken()) }, muteHttpExceptions: true });
    if (r.getResponseCode() === 200 && /^image\//.test(String(r.getHeaders()['Content-Type'] || ''))) { var b = Utilities.base64Encode(r.getBlob().getBytes()); if (b.length < 60000) img = 'data:' + (r.getBlob().getContentType() || 'image/jpeg') + ';base64,' + b; }
  } catch (err) {}
  eMergeP_('thumbs/' + encodeURIComponent(sku), { sku: sku, n: files.length, img: img || (files.length ? 'https://drive.google.com/thumbnail?id=' + files[0].id + '&sz=w200' : ''), at: new Date().toISOString() });
}
/** كل 10 دقايق: المنتجات اللي عند أحمد (فولدر معمول ولسه مش «تم») ← لو عدد الصور اتغيّر، العدّاد والمعرض يتحدّثوا */
function eV2ImgSweep_(force) {
  var c = CacheService.getScriptCache(); if (!force && c.get('V2IMGSW')) return 0; c.put('V2IMGSW', '1', 600);
  var P = PropertiesService.getScriptProperties(), M = JSON.parse(P.getProperty('V2_IMGN') || '{}'), n = 0;
  v2ListIds_('v2_products').forEach(function (p) {
    var a = p.ahm || {}; if (!eV2PicFolder_(p) || a.status === 'تم') return;
    try { var k = eV2ImgFiles_(eV2PicFolder_(p)).length; if (force || M[p.sku] !== k) { eV2Gallery_(p); M[p.sku] = k; n++; } } catch (err) {}
  });
  P.setProperty('V2_IMGN', JSON.stringify(M)); return n;
}
function eV2ImgSweepNow() { console.log('اتحدّث: ' + eV2ImgSweep_(true)); }
