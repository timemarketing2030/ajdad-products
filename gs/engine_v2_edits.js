
/* =====================================================================
 * ✏️ v2: تعديلات التطبيق (v2_edits) بنفس شكل edits القديمة {tab, row, col, value} ← عمليات v2
 *  الصف = صف المراية (tabs_v2)، والعمود = colIdx ← عنوان العمود ← العملية
 *  بعد التطبيق: حالة التعديل (applied / error + السبب) والمرايات اللي اتأثرت بتتبني تاني
 * ===================================================================== */
var V2_TAB_ROLE = { aly_prod: 'aliaa', aly_doc: 'aliaa', chr_seo: 'christina', chr_doc: 'christina', abd_seo: 'abdullah', din_prod: 'rehab', ahm_prod: 'designer' };
function eV2MirrorRow_(tab, row) {
  var t = eGet_('tabs_v2/' + tab); if (!t) return null; var j = JSON.parse(t.json);
  var r = (j.rows || []).filter(function (x) { return x.r === Number(row); })[0]; return r ? { t: j, r: r } : null;
}
function eV2Ok_(out) { return !(typeof out === 'string' && out && ['ok', 'same', 'updated'].indexOf(out) === -1); }
/** تعديل واحد ← عملية v2. بيرجّع {ok, msg, touched:[tabs]} */
function eV2ApplyEdit_(e) {
  var role = eV2RoleOf_(e.by), need = V2_TAB_ROLE[e.tab];
  if (e.tab === 'view') return eV2View_(e);
  if (/^(note|note_ack|push)$/.test(e.tab)) return eV2Note_(e);   // 📝 الملاحظات + 📲 الموبايلات   // 👁 معاينة/ترتيب صور (engine_v2_side.js)
  if (e.tab === 'abu_rule') return eV2RuleEdit_(e, role);   // ⚙️ قاعدة التسعير
  if (e.tab === 'salla_up') return eV2SallaEdit_(e, role);   // 🛒 الرفع على سلة (engine_v2_salla.js)
  var rq = eV2ApplyReqEdit_(e, role); if (rq) return rq;   // الطلبات والتسعير والاعتماد (engine_v2_reqs.js)
  if (!need) return { ok: false, msg: 'التاب ده لسه مش على النظام الجديد: ' + e.tab };
  if (role !== need && role !== 'admin') return { ok: false, msg: 'مش من صلاحيتك' };
  var M = eV2MirrorRow_(e.tab, e.row); if (!M) return { ok: false, msg: 'الصف مش موجود — حدّث الصفحة' };
  var i = (M.t.colIdx || []).indexOf(Number(e.col)), h = i >= 0 ? M.t.head[i] : '', sku = String(M.r.c[0] || ''), v = String(e.value == null ? '' : e.value);
  var path = 'v2_products/' + encodeURIComponent(sku), p = v2Doc_(path); eV2Guard_(p, sku);
  var job = function (kind, val) { return eV2Run_({ kind: kind, sku: sku, val: val || '', by: e.by }); };
  var out = 'ok';
  if (e.tab === 'aly_prod') {
    if (/إنشاء ملف الوصف/.test(h)) out = v === 'TRUE' ? job('files', 'desc') : 'ok';
    else if (/الحالة/.test(h)) { if (v === 'تم') out = job('aly_done'); else eMergeP_(path, { 'aly.status': v }); }
    else return { ok: false, msg: 'الخانة دي مقفولة' };
  } else if (e.tab === 'aly_doc') {
    var n = String(M.r.c[1]), type = M.r.c[5]; if (type !== 'كتابة') return { ok: false, msg: 'الخانة دي مقفولة' };
    var f = Object.assign({}, (p.aly || {}).fields || {}); f[n] = v; eMergeP_(path, { 'aly.fields': f }); out = job('desc');
  } else if (e.tab === 'chr_seo') {
    if (/إنشاء ملف السيو/.test(h)) out = v === 'TRUE' ? job('files', 'seo') : 'ok';
    else if (/تم النهائي/.test(h)) out = v === 'TRUE' ? job('final') : 'ok';
    else if (/^✏️ الحالة/.test(h)) { if (/جاهز لمراجعة/.test(v)) out = job('chr_ready'); else if (v === 'تم') out = job('final'); else eMergeP_(path, { 'chr.status': v }); }
    else return { ok: false, msg: 'الخانة دي مقفولة' };
  } else if (e.tab === 'chr_doc') {
    var n2 = Number(M.r.c[1]);
    if (n2 >= 1 && n2 <= 6) { var s = Object.assign({}, (p.chr || {}).seo || {}); s[String(n2)] = v; eMergeP_(path, { 'chr.seo': s }); out = job('seo'); }
    else if (n2 === 0) {   // 🔑 كرستينا بتحدّث الكلمات المفتاحية من فورم السيو (كانت مقفولة ← مكانش فيه أي مكان تعدّلها بعد «تم» الطلب)
      if (!p.req) return { ok: false, msg: 'المنتج ده مش مربوط بطلب — الكلمات بتتعدّل من الطلب' };
      var q0 = eV2Req_(p.req), old0 = ((q0.chr || {}).kws || []), ws0 = v.split(/\s*[\n,،;]\s*/).map(function (w) { return w.trim(); }).filter(String);
      if (!ws0.length) return { ok: false, msg: 'لازم كلمة مفتاحية واحدة على الأقل' };
      var kw0 = ws0.filter(function (w, i) { return ws0.indexOf(w) === i; }).map(function (w) { var o = old0.filter(function (k) { return k.w === w; })[0]; return { w: w, type: (o || {}).type || '', intent: (o || {}).intent || '' }; });
      eV2Run_({ kind: 'chr_reqs', sku: '', req: q0.code, val: JSON.stringify({ req: q0.code, kws: kw0 }), by: e.by });
      out = job('seo');   // التشيك يتحسب تاني بالكلمات الجديدة
    }
    else if (n2 === 23) out = job('hyper', v);
    else return { ok: false, msg: 'الخانة دي مقفولة' };
  } else if (e.tab === 'abd_seo') {
    if (/مراجعتك/.test(h)) out = job('seo_review', JSON.stringify({ review: v, note: (p.abd || {}).noteDraft || (p.abd || {}).note || '' }));
    else if (/ملاحظاتك/.test(h)) eMergeP_(path, { 'abd.noteDraft': v, 'abd.note': v });
    else if (/تعديلك/.test(h)) { var k = V2_SEO_LBL.filter(function (x) { return x[0].test(h); })[0]; if (!k) return { ok: false, msg: 'الخانة مش معروفة' }; var ed = {}; ed['abd.edits.' + k[2]] = v; eMergeP_(path, ed); }
    else return { ok: false, msg: 'الخانة دي مقفولة' };
  } else if (e.tab === 'din_prod') {
    var d = p.din || {}, val = { exists: d.exists || '', link: d.link || '', rating: d.rating || '', status: d.status || '' };
    if (/موجود على المتجر/.test(h)) val.exists = v; else if (/رابط المنتج/.test(h)) val.link = v; else if (/التقييم/.test(h)) val.rating = v; else if (/الحالة/.test(h)) val.status = v; else return { ok: false, msg: 'الخانة دي مقفولة' };
    out = job('din', JSON.stringify(val));
  } else if (e.tab === 'ahm_prod') {
    if (/اعمل فولدر/.test(h)) out = v === 'TRUE' ? job('files', 'pic') : 'ok';
    else if (/عدد الصور/.test(h)) out = job('ahm', JSON.stringify({ count: v }));
    else if (/الحالة/.test(h)) {   // «تم» ← المحرك يعدّ الصور اللي في الفولدر بنفسه (مش معتمد على عدّاد التطبيق)
      var st = { status: v };
      if (/تم/.test(v)) { try { var fidA = eV2PicFolder_(p); if (fidA) { var nA = eV2ImgFiles_(fidA).length; if (nA) st.count = nA; try { eV2Gallery_(p); } catch (err) {} } } catch (err) {} }
      out = job('ahm', JSON.stringify(st));
    }
    else return { ok: false, msg: 'الخانة دي مقفولة' };
  }
  return { ok: eV2Ok_(out), msg: eV2Ok_(out) ? '' : String(out), sku: sku, touched: 'prod' };
}
/** 🧹 كل تعديلات v2_edits المستنية ← تتطبق ← المرايات تتحدث مرة واحدة */
function eV2DrainEdits_(T0) {
  var all = v2ListIds_('v2_edits'), cut = Date.now() - 2 * 864e5;
  all.filter(function (x) { return x.status !== 'pending' && Date.parse(x.doneAt || x.at || 0) < cut; }).slice(0, 25).forEach(function (x) { try { eDel_('v2_edits/' + x._id); } catch (e) {} });   // 🧹 تعديلات خلصت من أكتر من يومين
  var list = all.filter(function (x) { return x.status === 'pending'; }).sort(function (a, b) { return String(a.at || '').localeCompare(String(b.at || '')); });
  eV2Tm_('editsList'); if (!list.length) return [];
  var res = [], T = Object.assign({}, T0 || {}), LG = [];
  list.forEach(function (e) {
    var r; try { r = eV2ApplyEdit_(e); } catch (err) { r = { ok: false, msg: String(err && err.message || err).slice(0, 200) }; }
    eMergeP_('v2_edits/' + e._id, { status: r.ok ? 'applied' : 'error', msg: r.msg || '', doneAt: new Date().toISOString() });
    res.push({ id: e._id, tab: e.tab, ok: r.ok, msg: r.msg }); LG.push({ e: e, r: r });
    if (r.ok && r.touched) T[r.touched] = 1;
    eV2Tm_('edit');
  });
  if (Object.keys(T).length) eV2MirrorsQuick(T);
  try { eV2Log_(LG); } catch (err) { Logger.log('log: ' + err); }   // 🕓 سجل المنتج
  return res;
}
/** المرايات بسرعة (من غير قراية ملفات). T = اللي اتأثر: req (طلب) / prod (منتج) / final / all — من غير T = كله */
function eV2MirrorsQuick(T) {
  T = T || { all: 1 }; var all = T.all || T.final;
  var PL = v2List_('v2_products').sort(function (a, b) { return String(a.sku).localeCompare(String(b.sku)); }), Q = {};
  v2List_('v2_requests').forEach(function (q) { Q[q.code] = q; });
  var c = CacheService.getScriptCache(), fl = c.get('V2FILES'), old;   // من الملخص القديم بنحتاج لينكات الملفات بس ← متخزنة في الكاش
  if (fl) old = { files: JSON.parse(fl) }; else { old = eGet_('board/products'); old = old ? JSON.parse(old.json) : null; try { c.put('V2FILES', JSON.stringify((old && old.files) || {}), 21600); } catch (e) {} }
  eV2Tm_('qLists'); eV2Board_(PL, Q, old); eV2Tm_('qBoard');
  if (all || T.prod) {
    eV2ProdTab_('aly_prod', 'aly', PL, Q, eV2CellAly_); eV2ProdTab_('chr_seo', 'chr', PL, Q, eV2CellChr_); eV2ProdTab_('abd_seo', 'abd', PL, Q, eV2CellAbd_);
    eV2ProdTab_('din_prod', 'din', PL, Q, eV2CellDin_); eV2ProdTab_('ahm_prod', 'ahm', PL, Q, eV2CellAhm_);
    eV2DocTabs_(PL, Q);
  } else if (T.req) { eV2ProdTab_('aly_prod', 'aly', PL, Q, eV2CellAly_); eV2DocTabs_(PL, Q); }   // كلمات/اقتراحات الطلب بتظهر عند عليا وفي فورم كرستينا
  eV2Tm_('qProd');
  if (all || T.req) { eV2AbuReqs_(Q, PL); eV2AbdReqs_(Q); eV2ChrReqs2_(Q); }
  try { eV2DraftTab_(PL, Q); } catch (err) { Logger.log('draft: ' + err); }   // 📋 المتابعة
  eV2Tm_('qReqs'); eV2AbuPrice_(Q, PL);   // «المطلوب منك» و«جاهز» بتتغيّر مع أي خطوة
  eV2Tm_('qPrice'); eV2FinalTab_(PL); eV2Tm_('qFinal');     // بيقرا بس الملفات النهائية اللي اتغيّرت
}
