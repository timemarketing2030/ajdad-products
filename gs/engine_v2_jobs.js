
/* =====================================================================
 * ⚡ v2: طابور الشغل + باب المحرك للتطبيق
 *  التطبيق بيكتب الكلام في v2 (المصدر) + وثيقة في v2_jobs {kind, sku, val?, at}
 *  وبعدين بيصحّي المحرك: POST للباب ده {t: توكن الدخول، sku}
 *  الباب: «أي حد» بس بيرفض أي طلب من غير توكن صحيح لعضو في members (نفس شرط دخول التطبيق)
 *  المحرك بيقرا الحالة من v2 ويطبّقها على الملفات (الشغل idempotent: نفس الحالة مرتين = نفس النتيجة)
 *  تريجر كل 5 دقايق بيكمّل أي شغل الباب مخلّصهوش (احتياطي)
 * ===================================================================== */
var E_WEB_KEY = 'AIzaSyC3GrtUG4kWfGi8IwcCzaE1HJ_FxAmH76Q';   // مفتاح الويب العام بتاع Firebase (نفس اللي في التطبيق)
var V2_DEL_ROLES = ['abuali', 'admin', 'owner', 'manager'];

function eDel_(path) {
  var r = UrlFetchApp.fetch(E_BASE + path, { method: 'delete', headers: eAuth_(), muteHttpExceptions: true });
  if (r.getResponseCode() >= 300 && r.getResponseCode() !== 404) throw new Error('Firestore delete ' + r.getResponseCode() + ' ' + path);
}
/** وثايق كوليكشن ومعاها الـ id */
function v2ListIds_(col) {
  var out = [], tok = '';
  do {
    var r = UrlFetchApp.fetch(E_BASE + col + '?pageSize=300' + (tok ? '&pageToken=' + tok : ''), { headers: eAuth_(), muteHttpExceptions: true });
    var j = JSON.parse(r.getContentText());
    (j.documents || []).forEach(function (d) { var o = { _id: d.name.split('/').pop() }; Object.keys(d.fields || {}).forEach(function (k) { o[k] = eDec_(d.fields[k]); }); out.push(o); });
    tok = j.nextPageToken || '';
  } while (tok);
  return out;
}

/** 🔐 مين اللي بيكلّمني؟ توكن دخول Firebase ← إيميل متفعّل ← عضو في members */
function eV2Who_(t) {
  if (!t) throw new Error('no-token');
  var c = CacheService.getScriptCache(), h = 'WHO:' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t)).slice(0, 40), hit = c.get(h);
  if (hit) return JSON.parse(hit);
  var r = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + E_WEB_KEY, { method: 'post', contentType: 'application/json', payload: JSON.stringify({ idToken: t }), muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('bad-token');
  var u = (JSON.parse(r.getContentText()).users || [])[0];
  if (!u || !u.email || !u.emailVerified) throw new Error('bad-token');
  var email = String(u.email).toLowerCase(), m = eGet_('members/' + encodeURIComponent(email));
  if (!m) throw new Error('not-member');
  var who = { email: email, role: m.role || '' };
  c.put(h, JSON.stringify(who), 300);
  return who;
}

/** شغلانة واحدة */
function eV2Run_(job) {
  var sku = job.sku, path = 'v2_products/' + encodeURIComponent(sku);
  if (job.kind === 'delete_req') return eV2DeleteReq(job.req || sku);
  if (job.kind === 'req_new') return eV2ReqNew_(job);
  if (job.kind === 'prod_new') return eV2ProdNew_(job);
  if (job.kind === 'price') return eV2Price_(job);
  if (job.kind === 'stage') return eV2Stage_(job);
  if (job.kind === 'approve') return eV2Approve_(job);
  if (job.kind === 'abd_items') return eV2AbdItems_(job);
  if (job.kind === 'abd_done') return eV2AbdDone_(job);
  if (job.kind === 'chr_reqs') return eV2ChrReqs_(job);
  if (job.kind === 'chr_done') return eV2ChrDone_(job);
  if (job.kind === 'chr_ready') return eV2ChrReady_(job);
  if (job.kind === 'seo_review') return eV2SeoReview_(job);
  if (job.kind === 'din') return eV2Din_(job);
  if (job.kind === 'ahm') return eV2Ahm_(job);
  var p = v2Doc_(path); eV2Guard_(p, sku);
  switch (job.kind) {
    case 'files': { var r = eV2MakeFiles(sku, job.val ? String(job.val).split(',') : null); try { eV2DescForm(sku); } catch (e) {} return r; }
    case 'desc': {   // لو عليا عدّلت بعد «تم»: التشيك ✅ ← الوصف الجديد يروح لكرستينا (🔁) • مش ✅ ← الحالة ترجع «جاري»
      var wd = eV2DescWrite(sku, (p.aly || {}).fields || {});
      if ((p.aly || {}).status === 'تم') { if (!wd.ok) eMergeP_(path, { 'aly.status': 'جاري' }); else wd.push = eV2DescToSeo(sku); }
      return wd;
    }
    case 'aly_done': {   // ✅ «تم» بتاعة عليا: المحرك بيتأكد إن التشيك كله ✅ وبعدين الوصف بيروح لكرستينا
      var w = eV2DescWrite(sku, (p.aly || {}).fields || {});
      if (!w.ok) return '⛔ تشيك الوصف لسه مش ✅ كله — مينفعش «تم» (فاضل: ' + (w.missing || []).join('، ') + ')';
      eMergeP_(path, { 'aly.status': 'تم' });
      return eV2DescToSeo(sku);
    }
    case 'push': return eV2DescToSeo(sku);
    case 'seo': return eV2SeoWrite(sku, (p.chr || {}).seo || {});
    case 'hyper': return eV2Hyper(sku, job.val);
    case 'final': return eV2BuildFinal(sku);
    case 'delete': return eV2Delete(sku);
  }
  throw new Error('kind? ' + job.kind);
}

/** 🧹 فضّي الطابور (sku = بس المنتج ده، أو كله). لازم يتنده وهو ماسك القفل */
function eV2Drain_(sku, who) {
  var jobs = v2ListIds_('v2_jobs').filter(function (j) { return !sku || j.sku === sku || j.req === sku; })
    .sort(function (a, b) { return String(a.at || '').localeCompare(String(b.at || '')); });
  var done = {}, res = [];
  jobs.forEach(function (j) {
    var key = j.kind + '|' + (j.sku || j.req);
    if (!eV2Allowed_(j)) { res.push({ id: j._id, kind: j.kind, err: 'role' }); eDel_('v2_jobs/' + j._id); return; }   // الصلاحية بتاعة اللي كتب الشغلانة (by) حسب نوعها   // الصلاحية بتاعة اللي كتب الشغلانة (by) مش اللي صحّى الباب
    try {
      // نفس الشغلانة لنفس المنتج مرتين ورا بعض ← مرة واحدة (بتقرا آخر حالة من v2 أصلاً) — إلا الهيبرة (كل واحدة عملية لوحدها)
      var out = (['hyper', 'req_new', 'prod_new', 'price', 'approve', 'abd_items', 'chr_reqs', 'seo_review', 'din', 'ahm'].indexOf(j.kind) === -1 && done[key]) ? 'dup' : eV2Run_(j);
      done[key] = 1;
      if (j.sku && out !== 'dup' && !/^delete/.test(j.kind)) {   // ⛔ الرفض بيتسجل على المنتج علشان التطبيق يعرض السبب (حتى لو التريجر هو اللي شغّلها)
        var refused = typeof out === 'string' && out !== '' && ['ok', 'same', 'updated'].indexOf(out) === -1, mm = {};
        mm['engineMsg.' + j.kind] = refused ? out : ''; try { eMergeP_('v2_products/' + encodeURIComponent(j.sku), mm); } catch (x) {}
      }
      eDel_('v2_jobs/' + j._id);
      res.push({ id: j._id, kind: j.kind, sku: j.sku, out: out });
    } catch (e) {
      var tries = (j.tries || 0) + 1, msg = String(e && e.message || e).slice(0, 300);
      if (tries >= 3) { eDel_('v2_jobs/' + j._id); try { if (j.sku) eMergeP_('v2_products/' + encodeURIComponent(j.sku), { engineErr: j.kind + ': ' + msg, engineAt: new Date().toISOString() }); } catch (x) {} }
      else eMergeP_('v2_jobs/' + j._id, { tries: tries, err: msg });
      res.push({ id: j._id, kind: j.kind, sku: j.sku, err: msg });
    }
  });
  return res;
}

/** 🚪 باب المحرك للتطبيق */
var V2_TM = [];   // ⏱️ توقيت كل خطوة (بيرجع مع رد الباب)
function eV2Tm_(k) { V2_TM.push(k + ':' + (Date.now() - (V2_TM.t0 || (V2_TM.t0 = Date.now())))); }
function doPost(e) {
  var t0 = Date.now(), out; V2_TM.length = 0; V2_TM.t0 = t0;
  try {
    var b = JSON.parse((e && e.postData && e.postData.contents) || '{}'), who = eV2Who_(b.t); eV2Tm_('who');
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(28000)) out = { ok: false, busy: true };
    else { try { eV2Tm_('lock'); var dj = eV2Drain_(b.sku || '', who); eV2Tm_('jobs'); var de = eV2DrainEdits_(dj.length ? { all: 1 } : null); if (dj.length && !de.length) eV2MirrorsQuick(); try { eV2Uploads_(); } catch (err) { Logger.log('ups: ' + err); } eV2Tm_('end'); out = { ok: true, done: dj, edits: de }; } finally { lock.releaseLock(); } }
  } catch (err) { out = { ok: false, err: String(err && err.message || err).slice(0, 200) }; }
  out.ms = Date.now() - t0; out.tm = V2_TM.slice();
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

/** ⏱️ احتياطي كل 5 دقايق: أي شغل الباب مخلّصهوش */
/** المسح مسموح بس لأدوار معيّنة — بندوّر على اللي كتب الشغلانة في members */
function eV2CanDel_(by) {
  if (!by) return false;
  var m = eGet_('members/' + encodeURIComponent(String(by).toLowerCase()));
  return !!m && V2_DEL_ROLES.indexOf(m.role) !== -1;
}
/** 🧪 صلاحية المسح: واحد مش أدمن ولا عضو ← لازم يترفض */
function eV2TestDelAuth() {
  var mem = v2ListIds_('members'), nonAdmin = mem.filter(function (x) { return x.role && V2_DEL_ROLES.indexOf(x.role) === -1; })[0];
  var ids = [['nobody@example.com', 'delete'], [nonAdmin ? nonAdmin._id : '', 'delete'], [nonAdmin ? nonAdmin._id : '', 'delete_req']].map(function (x) { var id = Utilities.getUuid(); ePut_('v2_jobs/' + id, { kind: x[1], sku: 'Prf_901', req: 'REQ-901', by: x[0], at: new Date().toISOString() }); return id; });
  var r = eV2Drain_('Prf_901', null), r2 = eV2Drain_('REQ-901', null);
  Logger.log(JSON.stringify({ nonAdminRole: nonAdmin && nonAdmin.role, r: r.concat(r2), prodLeft: !!v2Doc_('v2_products/Prf_901') }));
}
function eV2Tick() {
  var lock = LockService.getScriptLock(); if (!lock.tryLock(1000)) return;
  var P = PropertiesService.getScriptProperties();
  try {
    var r = eV2Drain_('', null).concat(eV2DrainEdits_()); try { eV2Uploads_(); } catch (err) {} try { eV2ImgSweep_(); } catch (err) {} try { eV2SallaRun_(); } catch (err) {}
    try { var c = CacheService.getScriptCache(); if (!c.get('V2WAIT')) { c.put('V2WAIT', '1', 600); eV2Waiting_(); } } catch (err) {}
    if (r.length) console.log(JSON.stringify(r).slice(0, 2000));
    P.setProperty('V2_LAST_TICK', String(Date.now()));
  } catch (err) { P.setProperty('V2_LAST_ERR', JSON.stringify({ t: Date.now(), m: String(err.message || err).slice(0, 150) })); throw err; } finally { lock.releaseLock(); }
}
function eV2InstallTick() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'eV2Tick') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('eV2Tick').timeBased().everyMinutes(5).create();
}

/** 🗑️ مسح منتج: فولدره (فيه كل ملفاته) للسلة + وثيقته في v2 */
function eV2Delete(sku) {
  var path = 'v2_products/' + encodeURIComponent(sku), p = v2Doc_(path); eV2Guard_(p, sku);
  var trashed = 0;
  if (p.folder) { try { DriveApp.getFolderById(p.folder).setTrashed(true); trashed++; } catch (e) {} }
  else { try { LegacyAbu().trashProductFolder_(sku); trashed++; } catch (e) {} }
  [(p.aly || {}).doc, (p.chr || {}).doc, (p.chr || {}).descDoc, (p.chr || {}).finalDoc].forEach(function (id) {   // لو ملف برّه الفولدر
    if (!id) return; try { var f = DriveApp.getFileById(id); if (!f.isTrashed()) { f.setTrashed(true); trashed++; } } catch (e) {}
  });
  eDel_(path);
  return { trashed: trashed };
}
/** 🗑️ مسح طلب: منتجاته الأول وبعدين الطلب */
function eV2DeleteReq(code) {
  var q = v2Doc_('v2_requests/' + code); if (!q) return 'no-req';
  if (!q.test && !E_V2_LIVE) throw new Error('🧪 المحرك الجديد لسه على طلبات التجربة بس: ' + code);
  var n = 0; v2List_('v2_products').filter(function (x) { return x.req === code; }).forEach(function (x) { eV2Delete(x.sku); n++; });
  eDel_('v2_requests/' + code);
  return { products: n };
}

/* ---- 🧪 تجربة الطابور: كل خطوة بوثيقة شغل والطابور بيخلّصها (نفس اللي الباب بيعمله) ---- */
function eV2TestQueue() {
  var sku = 'Prf_901', at = function () { return new Date().toISOString(); }, t0 = Date.now(), log = [];
  var q = function (kind, val) { ePut_('v2_jobs/' + Utilities.getUuid(), { kind: kind, sku: sku, val: val || '', at: at(), by: Session.getEffectiveUser().getEmail() }); };
  var step = function (name) { var r = eV2Drain_(sku, { role: 'admin' }); log.push({ step: name, ms: Date.now() - t0, r: JSON.stringify(r).slice(0, 300) }); };
  try { eV2Delete(sku); } catch (e) {}   // 🧪 ملفات التجربة اللي فاتت للسلة
  eV2TestSeed();                       // من الأول: منتج 🧪 جديد (من غير ملفات)
  ePut_('v2_requests/REQ-901', Object.assign(v2Doc_('v2_requests/REQ-901'), { test: true }));
  q('files'); step('files');
  var p = v2Doc_('v2_products/' + sku), want = { 'الميزة': 'ثبات يدوم طوال اليوم', 'مناسب لـ (الجملة)': 'المجالس والمناسبات والهدايا', 'الضمان (الجملة)': 'ضمان الأصالة',
    '✍️ الجملة': '🧪 مخلط تجربة المحرك 100 مل عطر شرقي فاخر بلمسة عطر عود فاخر، ثبات يدوم طوال اليوم، يناسب المجالس والمناسبات والهدايا، مع ضمان الأصالة في كل عبوة نقدمها لك',
    'النوع': 'مخلط عطري', 'الثبات': 'عالي', 'الفوحان': 'قوي', 'المقدمة': 'زعفران', 'القلب': 'ورد وعود', 'القاعدة': 'مسك' };
  var f = Object.assign({}, p.aly.fields || {}); (p.aly.form || []).forEach(function (r) { if (r.type === 'كتابة' && want[r.key] != null) f[String(r.n)] = want[r.key]; });
  eMergeP_('v2_products/' + sku, { 'aly.fields': f }); q('desc'); q('desc'); step('desc×2');   // التانية لازم تبقى dup
  eMergeP_('v2_products/' + sku, { 'aly.status': 'تم' }); q('push'); step('push');
  eMergeP_('v2_products/' + sku, { 'chr.seo': { 1: '🧪 مخلط تجربة المحرك 100 مل عطر شرقي فاخر بلمسة عود', 2: 'test-engine-blend-100ml',
    3: '🧪 مخلط تجربة المحرك 100 مل عطر شرقي فاخر بلمسة عطر عود فاخر وثبات يدوم طوال اليوم يناسب المجالس والمناسبات والهدايا مع ضمان الأصالة من أرض الأجداد',
    4: 'عطر شرقي\nعطر عود فاخر\nمخلط عطري\nعطور رجالية\nعطور نسائية\nهدايا عطور', 5: 'مخلط تجربة 100 مل\nعبوة مخلط عطري\nمخلط عطر شرقي\nهدية عطر فاخر\nمخلط بلمسة عود',
    6: '{"@context":"https://schema.org","@type":"Product","name":"🧪 مخلط تجربة المحرك 100 مل","sku":"Prf_901"}' } });
  q('seo'); step('seo');
  q('final'); step('final-blocked');   // لسه مفيش لينك ← لازم يرفض
  q('hyper', 'عطر شرقي = https://ajdad2030.com'); q('final'); step('hyper+final');
  p = v2Doc_('v2_products/' + sku);
  var sum = { alyOk: p.aly.ok, chrOk: p.chr.ok, links: (p.chr.links || []).length, final: !!p.chr.finalDoc, folder: p.folder, err: p.engineErr || '' };
  Logger.log(JSON.stringify({ sum: sum, log: log })); return sum;
}
/** 🧪 آخر خطوة: المسح بالطابور (يتعمل بعد ما نبص على الملفات) */
function eV2TestQueueDelete() {
  ePut_('v2_jobs/' + Utilities.getUuid(), { kind: 'delete_req', req: 'REQ-901', sku: '', at: new Date().toISOString(), by: Session.getEffectiveUser().getEmail() });
  var t0 = Date.now(), r = eV2Drain_('REQ-901', { role: 'admin' });
  Logger.log(JSON.stringify({ ms: Date.now() - t0, r: r, left: !!v2Doc_('v2_products/Prf_901') || !!v2Doc_('v2_requests/REQ-901') }));
}
