
/* =====================================================================
 * 💰 v2: شغل أبو علي (طلب جديد، منتج جديد، التسعير، 🚀، الاعتماد) + أدوار كل شغلانة
 *  كل شغلانة بتتأكد من دور اللي كتبها (by ← members)
 *  الأقسام وإعدادات الربح: v2_config/cats و v2_config/profit (eV2ImportConfig من الشيت مرة)
 *  🧪 قبل القلب: الطلبات والمنتجات الجديدة بتتعمل تجربة بس (REQ-9xx و Prefix_9xx)
 * ===================================================================== */
var V2_ROLES = {
  files: ['abuali', 'admin'], stage: ['abuali', 'admin'], req_new: ['abuali', 'admin'], prod_new: ['abuali', 'admin'], price: ['abuali', 'admin'], approve: ['abuali', 'admin'],
  desc: ['aliaa', 'admin'], aly_done: ['aliaa', 'admin'],
  push: ['aliaa', 'christina', 'admin'], seo: ['christina', 'admin'], hyper: ['christina', 'admin'], final: ['christina', 'admin'],
  chr_reqs: ['christina', 'admin'], chr_done: ['christina', 'admin'], chr_ready: ['christina', 'admin'],
  abd_items: ['abdullah', 'admin'], abd_done: ['abdullah', 'admin'], seo_review: ['abdullah', 'admin'],
  din: ['rehab', 'admin'], ahm: ['designer', 'admin'],
  delete: ['abuali', 'admin', 'owner', 'manager'], delete_req: ['abuali', 'admin', 'owner', 'manager']
};
var V2_FRAG = ['Prf', 'Mkh'];
var V2_WEIGHT_RE = /[(\[]?\s*[0-9٠-٩]+(?:[.,٫][0-9٠-٩]+)?\s*(?:كيلو ?جرام|كيلو|كجم|جرامات|جرام|غرامات|غرام|جم|غم|مللي|ملي|مل|تولات|تولة|تولا|أوقيات|أوقية|اوقية|أوقيه|اوقيه|قطع|قطعة|حبات|حبة|kg|gm|gr|g|ml|oz)\s*[)\]]?/gi;

function eV2RoleOf_(by) {
  if (!by) return '';
  var c = CacheService.getScriptCache(), k = 'ROLE:' + String(by).toLowerCase(), hit = c.get(k);
  if (hit !== null) return hit;
  var m = eGet_('members/' + encodeURIComponent(String(by).toLowerCase())), r = (m && m.role) || '';
  c.put(k, r, 300); return r;
}
function eV2Allowed_(job) { var R = V2_ROLES[job.kind]; return !!R && R.indexOf(eV2RoleOf_(job.by)) !== -1; }

/** ⚙️ الأقسام وإعدادات الربح من شيت أبو علي ← v2_config (بيتعاد بأمان) */
function eV2ImportConfig() {
  var ss = SpreadsheetApp.openById(E_FILES.ABU), A = LegacyAbu(), at = new Date().toISOString();
  var rows = A.catRows_(ss).map(function (c) { var o = {}; Object.keys(c).forEach(function (k) { var v = c[k]; o[k] = (typeof v === 'object' && v !== null) ? JSON.stringify(v) : v; }); return o; });
  ePut_('v2_config/cats', { rows: rows, at: at });
  var p = A.profitSettings_(ss); p.at = at; ePut_('v2_config/profit', p);
  Logger.log(JSON.stringify({ cats: rows.length, sample: rows.slice(0, 2), profit: p }));
}
function eV2Cfg_() {
  if (eV2Cfg_.c) return eV2Cfg_.c;
  return (eV2Cfg_.c = { cats: ((v2Doc_('v2_config/cats') || {}).rows) || [], profit: v2Doc_('v2_config/profit') || { ship: 0, pay: 0, mkt: 0 } });
}
function eV2Prefix_(path) {
  var rows = eV2Cfg_().cats, p = String(path || '').trim();
  var c = rows.filter(function (x) { return x.path === p; })[0] || rows.filter(function (x) { return p && String(x.path).indexOf(p + ' › ') === 0; })[0];
  return (c && c.prefix) || 'Gen';
}
function eV2Num2_(x) { if (x === '' || x == null) return null; var n = parseFloat(String(x).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/[^\d.\-]/g, '')); return isNaN(n) ? null : n; }
function eV2ProfitOf_(p) {
  if (p.cost == null || p.after == null) return null;
  var c = eV2Cfg_().profit, net = p.after / 1.15;
  return Math.round((net - p.cost - (p.ship === 'نعم' ? Number(c.ship) || 0 : 0) - p.after * (Number(c.pay) || 0) - net * (Number(c.mkt) || 0)) * 100) / 100;
}
/** اسم المنتج النهائي = الاسم من غير الوزن + الوزن (زي pnameFormula_) */
function eV2Pname_(name, weight) {
  if (!String(weight || '').trim()) return '';
  var clean = String(name || '').replace(V2_WEIGHT_RE, '').replace(/\s{2,}/g, ' ').replace(/[\s\-–—|،,]+$/, '').trim();
  return clean.toLowerCase().indexOf(String(weight).trim().toLowerCase()) !== -1 ? clean : (clean + ' ' + String(weight).trim()).trim();
}
function eV2Missing_(x, prefix) {
  var out = [];
  if (!String(x.name || '').trim()) out.push('الاسم');
  [['weight', 'الوزن'], ['cost', 'التكلفة'], ['before', 'قبل الخصم'], ['after', 'بعد الخصم'], ['ship', 'الشحن']].forEach(function (k) { if (x[k[0]] == null || !String(x[k[0]]).trim()) out.push(k[1]); });
  if (V2_FRAG.indexOf(prefix) !== -1) {
    var n = x.notes || {}, fm = [['top', 'الافتتاحية'], ['heart', 'القلب'], ['base', 'القاعدة']].filter(function (k) { return !String(n[k[0]] || '').trim(); });
    if (fm.length) out.push('🌸 ' + fm.map(function (k) { return k[1]; }).join(' و '));
  }
  return out;
}

/** 📥 طلب جديد */
function eV2ReqNew_(job) {
  var v = JSON.parse(job.val || '{}'), name = String(v.name || '').trim(); if (!name) return '⛔ اكتب اسم الطلب';
  var main = String(v.main || '').trim(), sub = String(v.sub || '').trim(), sub2 = String(v.sub2 || '').trim(), path = [main, sub, sub2].filter(String).join(' › ');
  if (!eV2Cfg_().cats.some(function (c) { return c.path === path; })) return '⛔ القسم مش موجود: ' + path;
  var test = !E_V2_LIVE, nums = v2ListIds_('v2_requests').map(function (q) { var m = String(q._id).match(/^REQ-(\d+)$/); return m ? Number(m[1]) : 0; })
    .filter(function (n) { return test ? n >= 900 : n < 900; });
  var n = Math.max.apply(null, [test ? 900 : 0].concat(nums)) + 1, code = 'REQ-' + ('00' + n).slice(-3);
  ePut_('v2_requests/' + code, { code: code, name: (test ? '🧪 ' : '') + name, main: main, sub: sub, sub2: sub2, path: path, notes: String(v.notes || ''),
    abd: { status: '', items: [], noteDesc: '', noteSeo: '' }, chr: { status: '', comps: [], kws: [] }, items: [], test: test, by: job.by, at: new Date().toISOString() });
  return { code: code };
}
/** ➕ منتج جديد في طلب: لو بياناته كاملة بياخد SKU على طول، وإلا بيستنى في items الطلب */
function eV2ProdNew_(job) {
  var v = JSON.parse(job.val || '{}'), q = v2Doc_('v2_requests/' + (v.req || '')); if (!q) return '⛔ الطلب مش موجود';
  if (!q.test && !E_V2_LIVE) return '⛔ 🧪 لسه على طلبات التجربة بس';
  var x = eV2ItemFrom_(v, {}), items = q.items || [];
  x.id = 'i_' + Utilities.getUuid().slice(0, 8);
  items.push(x); eMergeP_('v2_requests/' + q.code, { items: items });
  return eV2Promote_(q.code, x.id);
}
function eV2ItemFrom_(v, old) {
  var x = JSON.parse(JSON.stringify(old || {}));
  ['name', 'weight', 'ship', 'gender', 'abuNoteDesc', 'abuNoteSeo', 'approveNote', 'weightOf'].forEach(function (k) { if (k in v) x[k] = String(v[k] == null ? '' : v[k]).trim(); });
  ['cost', 'before', 'after'].forEach(function (k) { if (k in v) x[k] = eV2Num2_(v[k]); });
  x.notes = x.notes || {}; ['top', 'heart', 'base'].forEach(function (k) { if (k in v) x.notes[k] = String(v[k] == null ? '' : v[k]).trim(); });
  return x;
}
/** بند في الطلب اكتمل ← منتج بـ SKU في v2_products */
function eV2Promote_(code, id) {
  var q = v2Doc_('v2_requests/' + code), items = q.items || [], i = items.map(function (x) { return x.id; }).indexOf(id); if (i < 0) return '⛔ البند مش موجود';
  var x = items[i], prefix = eV2Prefix_(q.path);
  if (V2_FRAG.indexOf(prefix) !== -1 && eV2NotesFill_(q, x)) { items[i] = x; eMergeP_('v2_requests/' + code, { items: items }); }   // 🌸 تلقائي (engine_v2_notes.js)
  var miss = eV2Missing_(x, prefix);
  if (miss.length) { items[i].missing = miss; eMergeP_('v2_requests/' + code, { items: items }); return { item: id, missing: miss }; }
  var test = !!q.test, nums = v2List_('v2_products').map(function (p) { var m = String(p.sku).match(new RegExp('^' + prefix + '_(\\d+)$')); return m ? Number(m[1]) : 0; })
    .filter(function (n) { return test ? n >= 900 : n < 900; });
  var sku = prefix + '_' + ('00' + (Math.max.apply(null, [test ? 900 : 0].concat(nums)) + 1)).slice(-3);
  var p = { sku: sku, req: code, name: x.name, pname: eV2Pname_(x.name, x.weight), cat: q.path, weight: x.weight, cost: x.cost, before: x.before, after: x.after, ship: x.ship || '', gender: x.gender || '',
    notes: x.notes || {}, abuNoteDesc: x.abuNoteDesc || '', abuNoteSeo: x.abuNoteSeo || '', weightOf: x.weightOf || '', stage: false, approve: '', approveNote: '',
    aly: {}, chr: {}, abd: {}, ahm: {}, din: {}, test: test, at: new Date().toISOString() };
  p.profit = eV2ProfitOf_(p);
  ePut_('v2_products/' + sku, p);
  items.splice(i, 1); eMergeP_('v2_requests/' + code, { items: items });
  return { sku: sku, profit: p.profit };
}
/** ✏️ تسعير/تعديل: sku (منتج) أو item (بند لسه من غير SKU) */
function eV2Price_(job) {
  var v = JSON.parse(job.val || '{}');
  if (v.item) {
    var q = v2Doc_('v2_requests/' + v.req), items = (q && q.items) || [], i = items.map(function (x) { return x.id; }).indexOf(v.item); if (i < 0) return '⛔ البند مش موجود';
    items[i] = eV2ItemFrom_(v, items[i]); eMergeP_('v2_requests/' + q.code, { items: items });
    return eV2Promote_(q.code, v.item);
  }
  var path = 'v2_products/' + encodeURIComponent(job.sku), p = v2Doc_(path); eV2Guard_(p, job.sku);
  var x = eV2ItemFrom_(v, p), m = {};
  ['name', 'weight', 'cost', 'before', 'after', 'ship', 'gender', 'notes', 'abuNoteDesc', 'abuNoteSeo'].forEach(function (k) { m[k] = x[k] == null ? null : x[k]; });
  m.pname = eV2Pname_(x.name, x.weight); m.profit = eV2ProfitOf_(x);
  var miss = eV2Missing_(x, String(job.sku).split('_')[0]); m.missing = miss;
  eMergeP_(path, m);
  return miss.length ? '⚠️ ناقص: ' + miss.join('، ') : { profit: m.profit, pname: m.pname };
}
/** 🚀 جاهز للمرحلة الأولى ← الملفات تتعمل على طول */
function eV2Stage_(job) {
  var path = 'v2_products/' + encodeURIComponent(job.sku), p = v2Doc_(path); eV2Guard_(p, job.sku);
  var miss = eV2Missing_(p, String(job.sku).split('_')[0]); if (miss.length) return '⛔ كمّل الأول: ' + miss.join('، ');
  eMergeP_(path, { stage: true });
  var r = eV2MakeFiles(job.sku); try { eV2DescForm(job.sku); } catch (e) {}
  return r;
}
/** ✅ الاعتماد النهائي (بعد الملف النهائي) */
function eV2Approve_(job) {
  var v = JSON.parse(job.val || '{}'), path = 'v2_products/' + encodeURIComponent(job.sku), p = v2Doc_(path); eV2Guard_(p, job.sku);
  var a = String(v.approve || '').trim(); if (a.length > 40) return '⛔ قيمة الاعتماد طويلة';
  if (a && !((p.chr || {}).finalDoc)) return '⛔ لسه مفيش ملف نهائي — مينفعش يتعتمد';
  eMergeP_(path, { approve: a, approveNote: String(v.note || '').slice(0, 2000), approveAt: new Date().toISOString(), approveBy: job.by });
  return 'ok';
}

/** 🧪 شغل أبو علي بالطابور: طلب ← منتج ناقص ← تسعير يكمّله (SKU) ← 🚀 (ملفات) ← اعتماد من غير نهائي (مرفوض) ← مسح */
function eV2TestAbu() {
  var me = Session.getEffectiveUser().getEmail(), log = [], t0 = Date.now();
  var q = function (kind, sku, val) { ePut_('v2_jobs/' + Utilities.getUuid(), { kind: kind, sku: sku || '', req: '', val: JSON.stringify(val || {}), by: me, at: new Date().toISOString() }); };
  var run = function (name, key) { var r = eV2Drain_(key || '', null); log.push(name + ' (' + (Date.now() - t0) + 'ms): ' + JSON.stringify(r.map(function (x) { return x.err || x.out; })).slice(0, 300)); return r[0] && r[0].out; };
  var c = eV2Cfg_().cats.filter(function (x) { return x.prefix === 'Prf' && x.active; })[0];
  q('req_new', '', { name: 'طلب تجربة أبو علي', main: c.main, sub: c.sub, sub2: c.sub2 });
  var code = run('req_new').code;
  q('prod_new', '', { req: code, name: 'عطر تجربة 50 مل', weight: '50 مل', cost: 40 }); var r = run('prod_new (ناقص)');
  var item = r.item;
  q('price', '', { req: code, item: item, before: 150, after: 110, ship: 'نعم', top: 'برغموت', heart: 'ورد', base: 'مسك' }); var r2 = run('price (يكمّل)');
  var sku = r2.sku;
  q('approve', sku, { approve: 'معتمد' }); run('approve (مفيش نهائي)', sku);
  q('stage', sku); run('🚀 stage', sku);
  var p = v2Doc_('v2_products/' + sku);
  log.push('SKU ' + sku + ' • pname=' + p.pname + ' • profit=' + p.profit + ' • files=' + !!(p.aly || {}).doc + ' • engineMsg=' + JSON.stringify(p.engineMsg || {}));
  ePut_('v2_jobs/' + Utilities.getUuid(), { kind: 'delete_req', sku: '', req: code, val: '', by: me, at: new Date().toISOString() });
  run('delete_req', code);
  log.push('left: ' + (!!v2Doc_('v2_products/' + sku) || !!v2Doc_('v2_requests/' + code)));
  Logger.log(log.join('\n'));
}
