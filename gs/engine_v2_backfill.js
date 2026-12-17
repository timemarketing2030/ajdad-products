
/* ---- 📥 v2: نقل الكلام من ملفات المنتجات الحقيقية (قراية بس — مبيكتبش في أي ملف) ---- */
var V2_KEEP = { aly: ['form', 'fields', 'check', 'ok', 'missing'], chr: ['seo', 'check', 'ok', 'links', 'descChanged', 'finalAt', 'descText'] };
/** الاستيراد من الشيتات مبيمسحش الكلام اللي اتنقل من الملفات أو اللي التطبيق كتبه */
function eV2Keep_(p, old) {
  if (!old) return p;
  Object.keys(V2_KEEP).forEach(function (g) { p[g] = p[g] || {}; V2_KEEP[g].forEach(function (k) { if (old[g] && k in old[g] && !(k in p[g])) p[g][k] = old[g][k]; }); });
  ['engineMsg', 'folder', 'test', 'backfillAt', 'missing'].forEach(function (k) { if (k in old && !(k in p)) p[k] = old[k]; });
  return p;
}
/** sku واحد: فورم عليا + خانات السيو + اللينكات + التشيكات ← v2 */
function eV2BackfillOne_(p) {
  var m = { backfillAt: new Date().toISOString() }, a = p.aly || {}, c = p.chr || {}, C = LegacyChr();
  if (a.doc) {
    var f = eV2FormOf_(a.doc, p.sku, p.pname || p.name);
    m['aly.form'] = f.form; m['aly.fields'] = f.fields; m['aly.check'] = f.check;
    m['aly.ok'] = /^✅/.test(String(f.check || '').trim());
  }
  if (c.doc) {
    var body = DocumentApp.openById(c.doc).getBody(), q = p.req ? v2Doc_('v2_requests/' + p.req) : null;
    m['chr.seo'] = eV2SeoRead_(C, body);
    var rows = C.seoChecks_(body, eV2Kws_(q));
    m['chr.check'] = rows.map(function (r) { return r[1]; }).join('\n'); m['chr.ok'] = rows.every(function (r) { return r[2]; });
  }
  if (c.descDoc) m['chr.links'] = C.hyperLinks_(c.descDoc).links.map(function (l) { return { s: l.s, e: l.e, w: l.w, u: l.u }; });
  eMergeP_('v2_products/' + encodeURIComponent(p.sku), m);
  return { sku: p.sku, form: (m['aly.form'] || []).length, seo: !!m['chr.seo'], links: (m['chr.links'] || []).length, alyOk: m['aly.ok'], chrOk: m['chr.ok'] };
}
/** كل المنتجات الحقيقية (بيكمّل من مكان ما وقف لو الوقت خلص) */
function eV2Backfill() {
  if (E_V2_LIVE) throw new Error('⛔ النظام الجديد شغال — الـ backfill اتقفل');
  var t0 = Date.now(), st = v2Doc_('board/v2_backfill') || {}, done = st.done || [], errs = [], out = [];
  var ps = v2List_('v2_products').filter(function (p) { return !p.test && done.indexOf(p.sku) === -1; }).sort(function (a, b) { return a.sku.localeCompare(b.sku); });
  for (var i = 0; i < ps.length; i++) {
    if (Date.now() - t0 > 290000) break;
    try { out.push(eV2BackfillOne_(ps[i])); done.push(ps[i].sku); } catch (e) { errs.push(ps[i].sku + ': ' + String(e.message || e).slice(0, 150)); done.push(ps[i].sku); }
  }
  var left = ps.length - out.length - errs.length;
  ePut_('board/v2_backfill', { done: done, errs: errs.concat(st.errs || []), left: left, at: new Date().toISOString() });
  Logger.log(JSON.stringify({ n: out.length, left: left, errs: errs, sec: Math.round((Date.now() - t0) / 1000), sample: out.slice(0, 4),
    alyOk: out.filter(function (x) { return x.alyOk; }).length, chrOk: out.filter(function (x) { return x.chrOk; }).length, withLinks: out.filter(function (x) { return x.links; }).length }));
}
function eV2BackfillReset() { ePut_('board/v2_backfill', { done: [], errs: [], left: -1, at: new Date().toISOString() }); }

/** 🩹 17/12: إرجاع خانات الوصف والسيو من الملفات (السحب الأخير اتقطع بحد Firebase ومسحها) — مرة واحدة قبل ما الفريق يتحوّل */
function eV2BackfillNow() {
  E_V2_LIVE = false;
  try { if (!eGet_('board/v2_backfill_now')) { eV2BackfillReset(); ePut_('board/v2_backfill_now', { at: new Date().toISOString() }); } return eV2Backfill(); }
  finally { E_V2_LIVE = true; }
}
