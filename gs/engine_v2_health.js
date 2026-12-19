/* ================= 🩺 الفحص اليومي + ⏰ تذكير الفريق (19/12) =================
 *  eV2Health      ← كل يوم 8:30 الصبح (الرياض): يفحص الشغل الواقف، التعديلات/الصور اللي اترفضت، المحرك نفسه
 *                   ← board_v2/health (صفحة «🩺 الصحة» عند الأدمن) + إشعار للأدمن
 *  eV2Remind_     ← لكل واحد من الفريق عنده حاجة واقفة ≥ يومين: إشعار واحد في اليوم
 *                   مقفول لحد ما إسلام يوافق (Script Property V2_REMIND_ON = '1') — لحد كده بيتكتب «كان هيتبعت» بس
 *  «واقف من إمتى»: أول مرة الحاجة ظهرت «دورك» في المرايات (V2_SEEN) — بيتحدّث مع كل eV2Tick (كل 10 دقايق)
 */
var V2_H_TABS = [   // [التاب، الدور، عمود العلامة، الحاجة دي دوره؟]
  ['abu_reqs', 'abuali', /المطلوب منك/, function (v) { return /دورك/.test(v); }],
  ['abu_price', 'abuali', /المطلوب منك/, function (v) { return /^(🆕|②|⚠️ ناقص)/.test(v); }],
  ['abd_reqs', 'abdullah', /الحالة/, function (v, r) { return r.x && r.x.k === 'req' && !/تم/.test(v); }],
  ['chr_reqs', 'christina', /الحالة/, function (v, r) { return r.x && r.x.k === 'req' && !/تم/.test(v); }],
  ['abd_seo', 'abdullah', /دورك/, function (v) { return /دورك/.test(v); }],
  ['chr_seo', 'christina', /دورك/, function (v) { return /دورك/.test(v); }],
  ['aly_prod', 'aliaa', /دورك/, function (v) { return /دورك/.test(v); }],
  ['ahm_prod', 'designer', /دورك/, function (v) { return /دورك/.test(v); }],
  ['din_prod', 'rehab', /دورك/, function (v) { return /دورك/.test(v); }]
];
var V2_H_NAMES = { abuali: 'أبو علي', abdullah: 'عبدالله', christina: 'كرستينا', aliaa: 'عليا', designer: 'أحمد عبدالله', rehab: 'رحاب' };
var V2_H_DAYS = 2;
function eV2HVal_(c) { return String(Array.isArray(c) ? c[0] : (c == null ? '' : c)).trim(); }

/** الشغل المستني دلوقتي لكل واحد + من إمتى (بيحدّث V2_SEEN) */
function eV2Waiting_() {
  var P = PropertiesService.getScriptProperties(), seen = JSON.parse(P.getProperty('V2_SEEN') || '{}'), now = Date.now(), cur = {}, W = {};
  V2_H_TABS.forEach(function (d) {
    var t = eGet_('tabs_v2/' + d[0]); if (!t) return; var j; try { j = JSON.parse(t.json); } catch (e) { return; }
    var i = (j.head || []).findIndex(function (h) { return d[2].test(h); }); if (i < 0) return;
    (j.rows || []).forEach(function (r) {
      var v = eV2HVal_(r.c[i]); if (!v || !d[3](v, r)) return;
      var id = eV2HVal_(r.c[0]), name = eV2HVal_(r.c[1]); if (!id) return;
      var k = d[1] + '|' + id; if (cur[k]) return; cur[k] = 1; if (!seen[k]) seen[k] = now;   // نفس الطلب في تابين (الطلبات + التسعير) ← مرة واحدة
      (W[d[1]] = W[d[1]] || []).push({ k: k, tab: d[0], id: id, name: name.slice(0, 60), what: v.replace(/\s+/g, ' ').slice(0, 50), since: seen[k] });
    });
  });
  Object.keys(seen).forEach(function (k) { if (!cur[k]) delete seen[k]; });
  P.setProperty('V2_SEEN', JSON.stringify(seen));
  Object.keys(W).forEach(function (r) { W[r].sort(function (a, b) { return a.since - b.since; }); });
  return W;
}
function eV2Ago_(ms) { var d = Math.floor(ms / 864e5); if (d >= 1) return d === 1 ? 'يوم' : d === 2 ? 'يومين' : d + ' أيام'; var h = Math.floor(ms / 36e5); return h >= 1 ? h + ' ساعة' : 'لسه'; }

/** 🩺 التقرير */
function eV2HealthBuild_() {
  var now = Date.now(), W = eV2Waiting_(), P = PropertiesService.getScriptProperties(), out = { at: new Date().toISOString(), people: [], problems: [], reminders: [] };
  Object.keys(V2_H_NAMES).forEach(function (r) {
    var L = W[r] || [], late = L.filter(function (x) { return now - x.since >= V2_H_DAYS * 864e5; });
    out.people.push({ role: r, name: V2_H_NAMES[r], n: L.length, late: late.length, oldest: L.length ? now - L[0].since : 0, items: L.slice(0, 12) });
  });
  // ⛔ تعديلات اترفضت آخر 24 ساعة
  try {
    eV2Query_('v2_edits', 'status', 'error', 100).filter(function (e) { return now - Date.parse(e.at || 0) < 864e5; }).forEach(function (e) {
      out.problems.push({ kind: 'edit', txt: '⛔ تعديل اترفض — ' + eV2Name_(e.by) + ' (' + (V2_LOG_TABS[e.tab] || e.tab) + '): ' + String(e.msg || '').slice(0, 120), at: e.at });
    });
  } catch (err) { out.problems.push({ kind: 'engine', txt: '⚠️ مقدرتش أقرا التعديلات: ' + String(err.message || err).slice(0, 100) }); }
  // 📸 صور ماترفعتش
  try {
    eV2Query_('uploads', 'status', 'error', 50).filter(function (u) { return now - Date.parse(u.at || 0) < 3 * 864e5; }).forEach(function (u) {
      out.problems.push({ kind: 'upload', txt: '📸 صورة ماترفعتش — ' + eV2Name_(u.by) + ' — ' + u.sku + ' «' + u.name + '»: ' + String(u.msg || '').slice(0, 100), at: u.at });
    });
    eV2Query_('uploads', 'status', 'pending', 50).filter(function (u) { return now - Date.parse(u.at || 0) > 30 * 60e3; }).forEach(function (u) {
      out.problems.push({ kind: 'upload', txt: '📸 صورة مستنية من ' + eV2Ago_(now - Date.parse(u.at)) + ' ومارفعتش — ' + u.sku + ' «' + u.name + '»', at: u.at });
    });
  } catch (err) {}
  // 📁 عند أحمد وفولدره فاضي
  (W.designer || []).forEach(function (x) {
    var g = eGet_('thumbs/' + encodeURIComponent(x.id)); if (g && Number(g.n) > 0) return;
    if (now - x.since >= V2_H_DAYS * 864e5) out.problems.push({ kind: 'folder', txt: '📁 ' + x.id + ' — ' + x.name + ': عند أحمد من ' + eV2Ago_(now - x.since) + ' والفولدر لسه فاضي' });
  });
  // ⚙️ المحرك نفسه
  var lt = Number(P.getProperty('V2_LAST_TICK') || 0);
  if (lt && now - lt > 30 * 60e3) out.problems.push({ kind: 'engine', txt: '⚙️ المحرك آخر مرة اشتغل من ' + eV2Ago_(now - lt) + ' — المفروض كل 5 دقايق' });
  var le = P.getProperty('V2_LAST_ERR'); if (le) { try { var o = JSON.parse(le); if (now - o.t < 864e5) out.problems.push({ kind: 'engine', txt: '⚙️ آخر خطأ في المحرك: ' + o.m }); } catch (err) {} }
  // 🔕 الإشعارات
  try { var ps = JSON.parse((eGet_('board/push') || {}).json || '{}'); out.pushOff = Object.keys(V2_H_NAMES).filter(function (r) { return !ps[r]; }).map(function (r) { return V2_H_NAMES[r]; }); } catch (err) { out.pushOff = []; }
  // ⏰ التذكيرات
  out.reminders = eV2Remind_(out.people);
  return out;
}

/** ⏰ لكل واحد عنده حاجة واقفة ≥ يومين: رسالة واحدة في اليوم (لو V2_REMIND_ON = '1') */
function eV2Remind_(people) {
  var P = PropertiesService.getScriptProperties(), on = P.getProperty('V2_REMIND_ON') === '1', day = Utilities.formatDate(new Date(), 'Asia/Riyadh', 'yyyy-MM-dd');
  var sentM = JSON.parse(P.getProperty('V2_REMIND_DAY') || '{}'), res = [];
  people.forEach(function (p) {
    if (!p.late) return;
    var o = p.items[0], title = '⏰ ' + p.name + '، عندك ' + p.late + ' حاجة مستنياك من ' + eV2Ago_(Date.now() - o.since) + ' أو أكتر';
    var body = 'أقدمها: ' + o.name + ' (' + o.id + ') — افتح التطبيق وخلّصها 🙏';
    var r = { role: p.role, name: p.name, title: title, body: body, sent: false };
    if (on && sentM[p.role] !== day && !eV2Night_()) { try { eV2PushTo_(eV2Emails_([p.role]), title, body, 'remind'); r.sent = true; sentM[p.role] = day; } catch (err) { r.err = String(err.message || err).slice(0, 80); } }
    res.push(r);
  });
  P.setProperty('V2_REMIND_DAY', JSON.stringify(sentM));
  return res;
}

/** الصبح: التقرير + إشعار لإسلام */
function eV2Health() {
  var h = eV2HealthBuild_();
  ePut_('board_v2/health', { json: JSON.stringify(h), at: h.at });
  var late = h.people.filter(function (p) { return p.late; }), parts = [];
  late.forEach(function (p) { parts.push(p.name + ' ' + p.late + ' (أقدمها ' + eV2Ago_(p.oldest) + ')'); });
  if (h.problems.length) parts.push('⚠️ ' + h.problems.length + ' مشكلة');
  var title = late.length || h.problems.length ? '🩺 تقرير الصبح — محتاج تبص' : '🩺 تقرير الصبح — كله تمام';
  var body = parts.length ? 'واقف: ' + parts.join(' • ') : 'مفيش حاجة واقفة ولا مشاكل';
  try { eV2PushTo_(eV2Emails_(['admin']), title, body, 'health'); } catch (err) {}
  return h;
}
function eV2HealthNow() { var h = eV2HealthBuild_(); ePut_('board_v2/health', { json: JSON.stringify(h), at: h.at }); console.log(JSON.stringify(h).slice(0, 3000)); }
function eV2InstallHealth() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'eV2Health') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('eV2Health').timeBased().atHour(8).nearMinute(30).everyDays(1).inTimezone('Asia/Riyadh').create();
}
/** إسلام وافق على رسايل التذكير */
function eV2RemindOn() { PropertiesService.getScriptProperties().setProperty('V2_REMIND_ON', '1'); }
function eV2RemindOff() { PropertiesService.getScriptProperties().deleteProperty('V2_REMIND_ON'); }
/** مرة واحدة: اللي مستني دلوقتي ← «من ساعة النقل» (17/12 الصبح) بدل «لسه» */
function eV2SeedSeen() {
  var P = PropertiesService.getScriptProperties(); P.deleteProperty('V2_SEEN'); eV2Waiting_();
  var s = JSON.parse(P.getProperty('V2_SEEN') || '{}'), t0 = Date.parse('2026-12-17T07:14:00Z');
  Object.keys(s).forEach(function (k) { s[k] = Math.min(s[k], t0); }); P.setProperty('V2_SEEN', JSON.stringify(s));
  console.log(Object.keys(s).length + ' حاجة');
}
