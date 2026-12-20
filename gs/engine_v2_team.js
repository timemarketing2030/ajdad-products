
/* =====================================================================
 * 👥 v2: شغل عبدالله وكرستينا (على الطلب) + مراجعة السيو + رحاب + أحمد
 *  كل واحدة بتتأكد من دور اللي كتبها (V2_ROLES) — وقبل القلب على التجارب بس
 * ===================================================================== */
function eV2Req_(code) {
  var q = v2Doc_('v2_requests/' + code); if (!q) throw new Error('الطلب مش موجود: ' + code);
  if (!q.test && !E_V2_LIVE) throw new Error('🧪 المحرك الجديد لسه على طلبات التجربة بس: ' + code);
  return q;
}
function eV2Url_(u) { u = String(u || '').trim(); return /^https?:\/\/\S+$/.test(u) ? u : ''; }

/** 🔍 اقتراحات عبدالله للطلب: [{o: العرض, l: اللينك, n: اسم مقترح}] + ملاحظاته على الوصف/السيو */
function eV2AbdItems_(job) {
  var v = JSON.parse(job.val || '{}'), q = eV2Req_(v.req);
  var items = (v.items || []).map(function (x) { return { o: String(x.o || '').trim().slice(0, 300), l: eV2Url_(x.l), n: String(x.n || '').trim().slice(0, 200) }; })
    .filter(function (x) { return x.o || x.l || x.n; }).slice(0, 40);
  var m = { 'abd.items': items };
  if ('noteDesc' in v) m['abd.noteDesc'] = String(v.noteDesc || '').slice(0, 3000);
  if ('noteSeo' in v) m['abd.noteSeo'] = String(v.noteSeo || '').slice(0, 3000);
  eMergeP_('v2_requests/' + q.code, m);
  return { items: items.length };
}
/** ✅ عبدالله قفل الطلب ← يروح لكرستينا وأبو علي */
function eV2AbdDone_(job) {
  var v = JSON.parse(job.val || '{}'), q = eV2Req_(v.req);
  if (!((q.abd || {}).items || []).length) return '⛔ مفيش ولا اقتراح — ضيف اقتراح واحد على الأقل قبل «تم»';
  eMergeP_('v2_requests/' + q.code, { 'abd.status': 'تم', 'abd.doneAt': new Date().toISOString() });
  return 'ok';
}
/** 🏁 منافسين وكلمات كرستينا للطلب */
function eV2ChrReqs_(job) {
  var v = JSON.parse(job.val || '{}'), q = eV2Req_(v.req), m = {};
  if ('comps' in v) m['chr.comps'] = (v.comps || []).map(eV2Url_).filter(String).slice(0, 10);
  if ('kws' in v) m['chr.kws'] = (v.kws || []).map(function (k) { return { w: String(k.w || '').trim().slice(0, 100), type: String(k.type || '').trim().slice(0, 30), intent: String(k.intent || '').trim().slice(0, 30) }; })
    .filter(function (k) { return k.w; }).slice(0, 40);
  eMergeP_('v2_requests/' + q.code, m);
  return { comps: (m['chr.comps'] || []).length, kws: (m['chr.kws'] || []).length };
}
function eV2ChrDone_(job) {
  var v = JSON.parse(job.val || '{}'), q = eV2Req_(v.req), c = q.chr || {};
  if (!(c.kws || []).length) return '⛔ ضيفي كلمة مفتاحية واحدة على الأقل قبل «تم»';
  if (!(c.comps || []).length) return '⛔ ضيفي منافس واحد على الأقل قبل «تم»';
  eMergeP_('v2_requests/' + q.code, { 'chr.status': 'تم', 'chr.doneAt': new Date().toISOString() });
  return 'ok';
}
/** 👀 كرستينا: السيو جاهز لمراجعة عبدالله (التشيك لازم ✅ — زي v155) */
function eV2ChrReady_(job) {
  var path = 'v2_products/' + encodeURIComponent(job.sku), p = v2Doc_(path); eV2Guard_(p, job.sku);
  var w = eV2SeoWrite(job.sku, (p.chr || {}).seo || {});
  if (!w.ok) return '⛔ تشيك السيو لسه مش ✅ كله — مينفعش يروح لعبدالله' + ((w.badTxt || []).length ? ' (فاضل: ' + w.badTxt.join(' • ') + ')' : '');
  eMergeP_(path, { 'chr.status': 'جاهز لمراجعة عبدالله', 'abd.review': '', 'chr.readyAt': new Date().toISOString() });
  return 'ok';
}
/** 🧐 عبدالله يراجع السيو: موافق ← كرستينا تكمّل للنهائي • مطلوب تعديل ← يرجع لكرستينا بملاحظاته */
function eV2SeoReview_(job) {
  var v = JSON.parse(job.val || '{}'), path = 'v2_products/' + encodeURIComponent(job.sku), p = v2Doc_(path); eV2Guard_(p, job.sku);
  if ((p.chr || {}).status !== 'جاهز لمراجعة عبدالله') return '⛔ السيو لسه مش جاهز للمراجعة';
  var r = String(v.review || '').trim(); if (['موافق', 'مطلوب تعديل'].indexOf(r) === -1) return '⛔ اختار: موافق أو مطلوب تعديل';
  var note = String(v.note || '').slice(0, 3000);
  if (r === 'مطلوب تعديل' && !note.trim()) return '⛔ اكتب ملاحظاتك لكرستينا';
  var m = { 'abd.review': r, 'abd.note': note, 'abd.reviewAt': new Date().toISOString() };
  if (r === 'مطلوب تعديل') m['chr.status'] = 'جاري';
  eMergeP_(path, m);
  return 'ok';
}
/** 🛒 رحاب: المنتج موجود على المتجر؟ ← القرار (تعديل الحالي / إضافة جديد) */
function eV2Din_(job) {
  var v = JSON.parse(job.val || '{}'), path = 'v2_products/' + encodeURIComponent(job.sku), p = v2Doc_(path); eV2Guard_(p, job.sku);
  var ex = String(v.exists || '').trim(); if (ex && ['نعم', 'لا'].indexOf(ex) === -1) return '⛔ موجود على المتجر؟ نعم أو لا';
  var link = 'link' in v ? eV2Url_(v.link) : (p.din || {}).link || '';
  if ('link' in v && String(v.link || '').trim() && !link) return '⛔ اللينك لازم يبدأ بـ https://';
  if (ex === 'نعم' && !link) return '⛔ حطي لينك المنتج اللي على المتجر';
  var m = { 'din.exists': ex, 'din.link': link, 'din.decision': ex === 'نعم' ? 'تعديل المنتج الحالي' : ex === 'لا' ? 'إضافة منتج جديد' : '' };
  if ('rating' in v) m['din.rating'] = String(v.rating || '').slice(0, 30);
  if ('status' in v) m['din.status'] = String(v.status || '').slice(0, 40);
  eMergeP_(path, m);
  return 'ok';
}
/** 📸 أحمد: عدد الصور وحالته */
function eV2Ahm_(job) {
  var v = JSON.parse(job.val || '{}'), path = 'v2_products/' + encodeURIComponent(job.sku), p = v2Doc_(path); eV2Guard_(p, job.sku);
  var m = {};
  if ('count' in v) { var n = eV2Num2_(v.count); if (n == null || n < 0 || n > 200) return '⛔ عدد الصور مش مظبوط'; m['ahm.count'] = n; }
  if ('status' in v) m['ahm.status'] = String(v.status || '').slice(0, 40);
  if (m['ahm.status'] === 'تم' && !(m['ahm.count'] || (p.ahm || {}).count)) return '⛔ مفيش صور في فولدر المنتج — ارفع الصور الأول وبعدين دوس تم';
  eMergeP_(path, m);
  return 'ok';
}

/** 🧪 الفريق بالطابور على REQ-901 / Prf_901 */
function eV2TestTeam() {
  var me = Session.getEffectiveUser().getEmail(), log = [], t0 = Date.now(), sku = 'Prf_901', code = 'REQ-901';
  var q = function (kind, val, s) { Utilities.sleep(5); ePut_('v2_jobs/' + Utilities.getUuid(), { kind: kind, sku: s || '', req: s ? '' : code, val: JSON.stringify(val || {}), by: me, at: new Date().toISOString() }); };
  var run = function (name, key) { var r = eV2Drain_(key, null); log.push(name + ' (' + (Date.now() - t0) + 'ms): ' + JSON.stringify(r.map(function (x) { return x.err || x.out; })).slice(0, 200)); };
  q('abd_done', { req: code }); q('abd_items', { req: code, items: [] }); run('abd: تم من غير اقتراحات ثم مسح', code);
  q('abd_items', { req: code, items: [{ o: 'عطر تجربة 100 مل', l: 'https://example.com/a', n: '🧪 مخلط تجربة المحرك 100 مل' }], noteDesc: 'ركّز على الثبات' }); q('abd_done', { req: code }); run('abd: اقتراح + تم', code);
  q('chr_reqs', { req: code, comps: ['https://example.com/comp-a', 'مش لينك'], kws: [{ w: 'عطر شرقي', type: 'رئيسية', intent: 'شرائية' }, { w: 'عطر عود فاخر', type: 'فرعية', intent: 'شرائية' }] }); q('chr_done', { req: code }); run('chr: منافسين وكلمات + تم', code);
  q('chr_ready', {}, sku); run('chr_ready', sku);
  q('final', {}, sku); run('final قبل موافقة عبدالله', sku);
  q('seo_review', { review: 'مطلوب تعديل' }, sku); run('review تعديل من غير ملاحظة', sku);
  q('seo_review', { review: 'مطلوب تعديل', note: 'غيّري العنوان' }, sku); run('review تعديل', sku);
  q('chr_ready', {}, sku); q('seo_review', { review: 'موافق' }, sku); run('ready + موافق', sku);
  q('final', {}, sku); run('final', sku);
  q('din', { exists: 'نعم' }, sku); q('din', { exists: 'نعم', link: 'https://ajdad2030.com/p/1', rating: '4.8' }, sku); run('din', sku);
  q('ahm', { status: 'تم' }, sku); q('ahm', { count: 6, status: 'تم' }, sku); run('ahm', sku);
  var p = v2Doc_('v2_products/' + sku), r = v2Doc_('v2_requests/' + code);
  log.push(JSON.stringify({ chr: p.chr.status, review: p.abd.review, final: !!p.chr.finalAt, din: p.din, ahm: p.ahm, req: { abd: r.abd.status, chr: r.chr.status, comps: r.chr.comps.length, kws: r.chr.kws.length } }));
  Logger.log(log.join('\n'));
}
