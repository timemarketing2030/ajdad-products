
/* =====================================================================
 * 🪞 v2: مرايات الطلبات والتسعير والملف النهائي — من البيانات الجديدة بنفس شكل الشيتات
 *  abu_reqs (طلبات أبو علي) • abd_reqs (عبدالله) • chr_reqs (كرستينا) • abu_price (التسعير) • abu_final (صفحة الاعتماد)
 *  كل صف معاه x = مكانه في البيانات (طلب/اقتراح/منافس/كلمة/منتج/بند) عشان التعديل يروح لمكانه بالظبط
 * ===================================================================== */
function eV2Host_(u) { return String(u || '').replace(/^https?:\/\/(www\.)?/, '').split('/')[0]; }
function eV2Num_(v) { return v == null || v === '' ? '' : String(Math.round(Number(v) * 100) / 100); }   // زي الشيت: 29.41 / 71
/** ستايل لكل نوع صف من المراية القديمة: grp (📁) / req (صف الطلب) / sub (↳) / prod (منتج) */
function eV2Styles_(t, iCode, iSku) {
  var o = {}, R = t.rows || [], v = function (x) { return String(Array.isArray(x) ? x[0] : (x == null ? '' : x)); };
  R.forEach(function (r) {
    var c = r.c || [], code = v(c[iCode]), sub = c.some(function (x) { return v(x) === '↳'; }), sku = iSku >= 0 ? v(c[iSku]) : '';
    var k = /^📁/.test(v(c[0])) ? 'grp' : sub ? 'sub' : sku ? 'prod' : /^REQ-\d+$/.test(code) ? 'req' : '';
    if (k && o[k] == null) o[k] = r.s || '';
  });
  return o;
}
function eV2GrpRow_(t, path, n, done, cols) {
  var c = t.head.map(function () { return ''; }); c[0] = '📁 ' + path + '  —  ' + n + ' طلب' + (done ? '  (✅ ' + done + ' خلص)' : '');
  (cols || []).forEach(function (i) { if (i >= 0) c[i] = '⇅ افتح/اقفل'; });
  return c;
}
/** الطلبات مترتبة بالقسم (نفس ترتيب الأقسام في الإعدادات) */
function eV2ReqGroups_(Q) {
  var order = eV2Cfg_().cats.map(function (c) { return c.path; }), G = {};
  Object.keys(Q).sort().forEach(function (code) { var p = Q[code].path || '—'; (G[p] = G[p] || []).push(Q[code]); });
  return Object.keys(G).sort(function (a, b) { var x = order.indexOf(a), y = order.indexOf(b); return (x < 0 ? 999 : x) - (y < 0 ? 999 : y) || a.localeCompare(b); }).map(function (p) { return { path: p, reqs: G[p] }; });
}
function eV2Col_(t, re) { for (var i = 0; i < t.head.length; i++) if (re.test(t.head[i])) return i; return -1; }

/* ---- 📥 طلبات أبو علي ---- */
function eV2AbuReqs_(Q, P) {
  var t = eV2Tpl_('abu_reqs'); if (!t) return 0;
  var C = function (re) { return eV2Col_(t, re); }, iC = C(/كود الطلب/), st = eV2Styles_(t, iC, -1), rows = [], r = 3;
  var I = { name: C(/ابحث عن/), main: C(/القسم الرئيسي/), sub: C(/^✏️ الفرعي/), sub2: C(/فرعي الفرعي/), notes: C(/^✏️ ملاحظات/), sugg: C(/اقتراحات عبدالله/), abd: C(/حالة عبدالله/), comps: C(/^🔒 المنافسين/), kws: C(/الكلمات المفتاحية/), chr: C(/حالة كرستينا/), n: C(/المنتجات اللي اتعملت/), todo: C(/المطلوب منك/) };
  eV2ReqGroups_(Q).forEach(function (g) {
    var nDone = g.reqs.filter(function (q) { return P.some(function (p) { return p.req === q.code; }); }).length;
    rows.push({ r: r++, c: eV2GrpRow_(t, g.path, g.reqs.length, nDone, [2]), s: st.grp || '', h: 0, x: { k: 'grp' } });
    g.reqs.forEach(function (q) {
      var a = q.abd || {}, ch = q.chr || {}, ab = a.status === 'تم', cd = ch.status === 'تم', n = P.filter(function (p) { return p.req === q.code; }).length, w = [];
      if (!ab) w.push('عبدالله'); if (!cd) w.push('كرستينا');
      var c = t.head.map(function () { return ''; }), it = a.items || [], cp = ch.comps || [], kw = ch.kws || [];
      c[iC] = q.code; c[I.name] = q.name || ''; c[I.main] = q.main || ''; c[I.sub] = q.sub || ''; if (I.sub2 >= 0) c[I.sub2] = q.sub2 || ''; c[I.notes] = q.notes || '';
      c[I.sugg] = it.map(function (x) { return '🔹 ' + (x.n || '(من غير اسم مقترح)') + ' ← ' + (x.o || '') + (x.l ? ' | ' + x.l : ''); }).join('\n');
      c[I.abd] = ab ? '✅ خلص' : (a.status || '⏳ لسه'); c[I.comps] = cp.join('\n'); c[I.kws] = kw.map(function (k) { return [k.w, k.type || '', k.intent || ''].join(' — '); }).join('\n');
      c[I.chr] = cd ? '✅ خلص' : (ch.status || '⏳ لسه'); c[I.n] = String(n);
      c[I.todo] = w.length ? '⏳ مستني ' + w.join(' ') : n ? '✅ اتعمل منه ' + n + ' منتج' : '📥 دورك: سعّر الاقتراحات في التسعير';
      var hid = n ? 1 : 0;
      rows.push({ r: r++, c: c, s: st.req || '', h: hid, x: { k: 'req', req: q.code } });
      for (var i = 0; i < Math.max(it.length, cp.length, kw.length); i++) {
        var s = t.head.map(function () { return ''; }); s[I.name] = '↳';
        if (it[i]) { s[I.sugg] = '🔹 ' + (it[i].n || '(من غير اسم مقترح)') + '  ←  ' + (it[i].o || ''); if (it[i].l) s[I.abd] = ['🔗 افتح العرض', it[i].l]; }
        if (cp[i]) s[I.comps] = ['🏁 ' + eV2Host_(cp[i]), cp[i]];
        if (kw[i]) s[I.kws] = [kw[i].w, kw[i].type || '', kw[i].intent || ''].join(' — ');
        rows.push({ r: r++, c: s, s: st.sub || '', h: 1, x: { k: 'sub', req: q.code, i: i } });
      }
    });
  });
  return eV2Put_('abu_reqs', t, rows);
}

/* ---- 🔍 طلبات عبدالله ---- */
function eV2AbdReqs_(Q) {
  var t = eV2Tpl_('abd_reqs'); if (!t) return 0;
  var C = function (re) { return eV2Col_(t, re); }, iC = C(/كود الطلب/), st = eV2Styles_(t, iC, -1), rows = [], r = 3;
  var I = { name: C(/^🔒 الطلب$/), path: C(/^🔒 القسم$/), notes: C(/ملاحظات أبو علي/), o: C(/اسم العرض/), l: C(/لينك العرض/), n: C(/الاسم المقترح/), add: C(/ضيف منتج/), d: C(/مقترحات على الوصف/), s: C(/مقترحات على السيو/), st: C(/الحالة/) };
  eV2ReqGroups_(Q).forEach(function (g) {
    rows.push({ r: r++, c: eV2GrpRow_(t, g.path, g.reqs.length, g.reqs.filter(function (q) { return (q.abd || {}).status === 'تم'; }).length, [I.o]), s: st.grp || '', h: 0, x: { k: 'grp' } });
    g.reqs.forEach(function (q) {
      var a = q.abd || {}, it = a.items || [], dn = a.status === 'تم', c = t.head.map(function () { return ''; });
      c[iC] = q.code; c[I.name] = q.name || ''; c[I.path] = q.path || ''; c[I.notes] = q.notes || ''; c[I.o] = '⇅ افتح/اقفل';
      c[I.l] = it.length ? '📦 ' + it.length + ' اقتراح: ' + it.map(function (x) { return x.n || x.o; }).filter(String).join(' • ') : '';
      c[I.add] = 'FALSE'; c[I.d] = a.noteDesc || ''; c[I.s] = a.noteSeo || ''; c[I.st] = a.status || '';
      rows.push({ r: r++, c: c, s: st.req || '', h: dn ? 1 : 0, x: { k: 'req', req: q.code } });
      for (var i = 0; i <= it.length; i++) {   // + صف فاضي في الآخر: الكتابة فيه = اقتراح جديد
        var s = t.head.map(function () { return ''; }), x = it[i] || {}; s[iC] = q.code; s[I.path] = '↳';
        s[I.o] = x.o || ''; s[I.l] = /^https?:\/\//.test(x.l || '') ? [x.l, x.l] : ''; s[I.n] = x.n || '';
        rows.push({ r: r++, c: s, s: st.sub || '', h: dn ? 1 : 0, x: { k: 'sub', req: q.code, i: i } });
      }
    });
  });
  return eV2Put_('abd_reqs', t, rows);
}

/* ---- 🏁 طلبات كرستينا ---- */
function eV2ChrReqs2_(Q) {
  var t = eV2Tpl_('chr_reqs'); if (!t) return 0;
  var C = function (re) { return eV2Col_(t, re); }, iC = C(/كود الطلب/), st = eV2Styles_(t, iC, -1), rows = [], r = 3;
  var I = { name: C(/^🔒 الطلب$/), path: C(/^🔒 القسم$/), l: C(/لينك المنافس/), k: C(/الكلمات المفتاحية/), ty: C(/نوع الكلمة/), in: C(/نية البحث/), add: C(/ضيف صف/), st: C(/الحالة/) };
  var L = t.head.map(function (h, i) { return /^🔗 \d+$/.test(h) ? i : -1; }).filter(function (i) { return i >= 0; });
  eV2ReqGroups_(Q).forEach(function (g) {
    rows.push({ r: r++, c: eV2GrpRow_(t, g.path, g.reqs.length, g.reqs.filter(function (q) { return (q.chr || {}).status === 'تم'; }).length, [I.l]), s: st.grp || '', h: 0, x: { k: 'grp' } });
    g.reqs.forEach(function (q) {
      var ch = q.chr || {}, cp = ch.comps || [], kw = ch.kws || [], dn = ch.status === 'تم', c = t.head.map(function () { return ''; });
      c[iC] = q.code; c[I.name] = q.name || ''; c[I.path] = q.path || ''; c[I.l] = '⇅ افتح/اقفل'; c[I.k] = '🏁 ' + cp.length + ' منافس • 🔑 ' + kw.length + ' كلمة';
      c[I.add] = 'FALSE'; c[I.st] = ch.status || '';
      var AL = ((q.abd || {}).items || []).map(function (z) { return z.l; }).filter(String);   // 🔗 = لينكات عروض عبدالله (تشوفها كرستينا)
      L.forEach(function (j, n) { if (AL[n]) c[j] = ['🔗 ' + eV2Host_(AL[n]), AL[n]]; });
      rows.push({ r: r++, c: c, s: st.req || '', h: dn ? 1 : 0, x: { k: 'req', req: q.code } });
      for (var i = 0; i <= Math.max(cp.length, kw.length); i++) {   // + صف فاضي في الآخر
        var s = t.head.map(function () { return ''; }); s[iC] = q.code; s[I.path] = '↳';
        if (cp[i]) s[I.l] = [cp[i], cp[i]]; if (kw[i]) { s[I.k] = kw[i].w || ''; s[I.ty] = kw[i].type || ''; s[I.in] = kw[i].intent || ''; }
        rows.push({ r: r++, c: s, s: st.sub || '', h: dn ? 1 : 0, x: { k: 'sub', req: q.code, i: i } });
      }
    });
  });
  return eV2Put_('chr_reqs', t, rows);
}

/* ---- 💰 التسعير ---- */
var V2_PF = { name: /^✏️ اسم المنتج/, weight: /^✏️ الوزن/, cost: /^✏️ التكلفة/, before: /^✏️ السعر قبل/, after: /^✏️ السعر بعد/, ship: /شحن مجاني/, top: /الافتتاحية/, heart: /🌸 القلب/, base: /🌸 القاعدة/, gender: /الجنس/, abuNoteDesc: /ملاحظات أبو علي على الوصف/, abuNoteSeo: /ملاحظات أبو علي على السيو/ };
/** «✅ جاهز» في التسعير = الفريق الأربعة خلّصوا (عليا + كرستينا النهائي + رحاب + أحمد) — نفس الشيت */
function eV2TeamDone_(p) { var a = p.aly || {}, c = p.chr || {}, d = p.din || {}, h = p.ahm || {}; return a.status === 'تم' && (!!c.final || c.status === 'تم') && d.status === 'تم' && h.status === 'تم'; }
/** خانة «🔍 راجع المنتج كامل»: الحالة + الملفات اللي موجودة، واللينك على الملف النهائي */
function eV2RevCell_(p) {
  if (!p.stage) return '';
  var c = p.chr || {}, ap = String(p.approve || ''), L = [];
  if (c.finalDoc) L.push('📋 الصفحة الجاهزة'); if ((p.aly || {}).doc) L.push('✍️ الوصف'); if (c.doc) L.push('🔎 السيو'); if ((p.ahm || {}).folder || p.folder) L.push('📸 الصور');
  var lines = ['🔍 ' + (/معتمد/.test(ap) ? '✅ معتمد' : /مرفوض/.test(ap) ? '⛔ مرفوض' : eV2Where_(p))];
  for (var i = 0; i < L.length; i += 2) lines.push(L.slice(i, i + 2).join('  •  '));
  if ((p.din || {}).link) lines.push('🏪 على المتجر');
  var lk = c.finalDoc ? 'https://docs.google.com/open?id=' + c.finalDoc : c.doc ? 'https://docs.google.com/document/d/' + c.doc + '/edit' : '';
  return lk ? [lines.join('\n'), lk] : lines.join('\n');
}
function eV2PriceTodo_(p) {
  var ap = String(p.approve || ''), neg = Number(p.profit) < 0 ? '  ⚠️ الربح بالسالب' : '', miss = eV2Missing_(p, String(p.sku).split('_')[0]);
  if (/معتمد/.test(ap)) return '✅ اتسلّم للتبييض' + neg;
  if (/مرفوض/.test(ap)) return '⛔ مرفوض';
  if (miss.length) return (p.stage ? '⛔ نزل وناقص: ' : '⚠️ ناقص: ') + miss.join('، ');
  if (!p.stage) return '① دورك: علّم ✔ «🚀 جاهز للمرحلة الأولى»' + neg;
  if (eV2TeamDone_(p)) return '② الفريق خلّص — راجع واعتمد' + neg;
  return '⏳ مع الفريق' + neg;
}
function eV2AbuPrice_(Q, P) {
  var t = eV2Tpl_('abu_price'); if (!t) return 0;
  var C = function (re) { return eV2Col_(t, re); }, iC = C(/كود الطلب/), iS = C(/^🔒 SKU/), st = eV2Styles_(t, iC, iS), rows = [], r = 3;
  var I = { del: C(/^🗑️ امسح/), rn: C(/الطلب \/ الاسم/), sugg: C(/اقتراحات عبدالله/), link: C(/لينك العرض/), comps: C(/منافسين كرستينا/), full: C(/^🔒 اسم المنتج/), profit: C(/صافي الربح/), ready: C(/جاهز للاعتماد/),
    stage: C(/جاهز للمرحلة الأولى/), rev: C(/راجع المنتج كامل/), apv: C(/الاعتماد النهائي/), anote: C(/^✏️ ملاحظات$/), more: C(/وزن تاني/), ws: C(/الأوزان دي/), todo: C(/المطلوب منك/) };
  Object.keys(V2_PF).forEach(function (k) { I[k] = C(V2_PF[k]); });
  eV2ReqGroups_(Q).forEach(function (g) {
    var RQ = g.reqs.filter(function (q) { return (q.abd || {}).status === 'تم' || P.some(function (p) { return p.req === q.code; }); });   // بلوك التسعير بيتعمل لما عبدالله يقفل
    if (!RQ.length) return;
    var doneN = RQ.filter(function (q) { var ps = P.filter(function (p) { return p.req === q.code; }); return ps.length && ps.every(function (p) { return /معتمد|مرفوض/.test(String(p.approve || '')); }) && !(q.items || []).length; }).length;
    rows.push({ r: r++, c: eV2GrpRow_(t, g.path, RQ.length, doneN, [I.name]), s: st.grp || '', h: 0, x: { k: 'grp' } });
    RQ.forEach(function (q) {
      var ps = P.filter(function (p) { return p.req === q.code; }), it = (q.items || []), a = q.abd || {}, cp = (q.chr || {}).comps || [];
      var sugg = (a.items || []).map(function (x) { return '🔹 ' + (x.n ? x.n + ' ← ' + x.o : x.o); }).join('\n'), firstL = ((a.items || []).filter(function (x) { return x.l; })[0] || {}).l || '';
      var sc = sugg ? (firstL ? [sugg, firstL] : sugg) : '', cc = cp.length ? [cp.map(function (u) { return '🏁 ' + eV2Host_(u); }).join('\n'), cp[0]] : '';
      var priced = ps.filter(function (p) { return p.cost != null && p.before != null && p.after != null; }).length, staged = ps.filter(function (p) { return p.stage; }).length, closed = ps.filter(function (p) { return /معتمد|مرفوض/.test(String(p.approve || '')); }).length;
      var allDone = ps.length && closed === ps.length && !it.length;
      var htodo = !ps.length && !it.length ? '🆕 اختار "✅ ضيف منتج دلوقتي" وضيف المنتجات'
        : ps.some(function (p) { return !p.stage && !eV2Missing_(p, String(p.sku).split('_')[0]).length; }) ? '① فيه منتجات مستنية ✔ «🚀 جاهز للمرحلة الأولى»' : it.length ? '🆕 فيه منتجات ناقصها سعر' : allDone ? '✅ الطلب خلص' : '⏳ مع الفريق';
      var c = t.head.map(function () { return ''; });
      c[I.del] = 'FALSE'; c[iC] = q.code; c[I.rn] = q.name || ''; c[I.sugg] = sc; c[I.comps] = cc; c[I.name] = '➕ اضغط هنا — ضيف منتج للطلب'; c[I.weight] = '⇅ افتح/اقفل';
      c[I.cost] = ps.length || it.length ? '📦 ' + (ps.length + it.length) + ' منتج • ' + priced + ' اتسعّر • ' + staged + ' نزل للفريق • ' + closed + ' اتقفل' : '📦 لسه مفيش منتجات';
      c[I.todo] = htodo;
      if (ps.length) c[I.rev] = eV2RevCell_(ps[0]);
      rows.push({ r: r++, c: c, s: st.req || '', h: allDone ? 1 : 0, x: { k: 'req', req: q.code } });
      ps.forEach(function (p) {
        var s = t.head.map(function () { return ''; }), n = p.notes || {}, ch = p.chr || {};
        s[I.del] = 'FALSE'; s[iC] = q.code; s[I.sugg] = sc; s[I.comps] = cc;
        s[I.name] = p.name || ''; s[I.weight] = eV2Txt_(p.weight); s[I.cost] = eV2Num_(p.cost); s[I.before] = eV2Num_(p.before); s[I.after] = eV2Num_(p.after); s[I.ship] = eV2Txt_(p.ship);
        s[I.top] = n.top || ''; s[I.heart] = n.heart || ''; s[I.base] = n.base || ''; s[iS] = p.sku; s[I.full] = p.pname || ''; s[I.profit] = eV2Num_(p.profit);
        s[I.ready] = eV2TeamDone_(p) ? '✅ جاهز' : p.stage ? '⏳ لسه' : ''; s[I.abuNoteDesc] = p.abuNoteDesc || ''; s[I.abuNoteSeo] = p.abuNoteSeo || ''; s[I.stage] = p.stage ? 'TRUE' : 'FALSE';
        s[I.rev] = eV2RevCell_(p);
        s[I.apv] = eV2Txt_(p.approve); if (I.anote >= 0) s[I.anote] = p.approveNote || ''; s[I.more] = 'FALSE'; s[I.ws] = p.weights || ''; s[I.todo] = eV2PriceTodo_(p); if (I.gender >= 0) s[I.gender] = p.gender || '';
        rows.push({ r: r++, c: s, s: st.prod || '', h: /معتمد/.test(String(p.approve || '')) ? 1 : 0, x: { k: 'prod', req: q.code, sku: p.sku } });
      });
      it.forEach(function (x) {
        var s = t.head.map(function () { return ''; }), n = x.notes || {}, empty = !x.name && !x.weight && x.cost == null && x.before == null && x.after == null;
        s[I.del] = 'FALSE'; s[iC] = q.code; s[I.sugg] = sc; s[I.comps] = cc;
        s[I.name] = x.name || ''; s[I.weight] = eV2Txt_(x.weight); s[I.cost] = eV2Num_(x.cost); s[I.before] = eV2Num_(x.before); s[I.after] = eV2Num_(x.after); s[I.ship] = eV2Txt_(x.ship);
        s[I.top] = n.top || ''; s[I.heart] = n.heart || ''; s[I.base] = n.base || ''; s[I.stage] = 'FALSE'; s[I.more] = 'FALSE'; if (I.gender >= 0) s[I.gender] = x.gender || '';
        s[I.todo] = empty ? '🆕 اكتب الاسم والوزن والتكلفة والأسعار' : '⚠️ ناقص: ' + (x.missing || eV2Missing_(x, eV2Prefix_(q.path))).join('، ');
        rows.push({ r: r++, c: s, s: st.prod || '', h: 0, x: { k: 'item', req: q.code, item: x.id } });
      });
    });
  });
  return eV2Put_('abu_price', t, rows);
}

/* ---- ✅ صفحة الاعتماد (abu_final): الملف النهائي لكل منتج مستني اعتماد أبو علي ---- */
var V2_FIN_SEC = { '1': 'data', '2': 'desc', '3': 'tags', '4': 'seo', '5': 'extra' };
var V2_FIN_LBL = { 'اسم المنتج': 'name', 'السعر': 'price', 'سعر التكلفة': 'cost', 'السعر المخفض': 'sale', 'رمز التخزين (SKU)': 'sku', 'العنوان الفرعي (35 حرف بالكتير)': 'subtitle', 'شحن مجاني؟': 'ship',
  'عنوان صفحة المنتج (Page Title)': 'title', 'رابط صفحة المنتج (SEO Page URL)': 'url', 'وصف صفحة المنتج (Page Description)': 'mdesc', 'Alt الصور': 'alt', 'السكيما (Schema)': 'schema' };
var V2_FIN_ENT = { nbsp: ' ', quot: '"', apos: "'", lt: '<', gt: '>', bull: '•', mdash: '—', ndash: '–', larr: '←', rarr: '→', hellip: '…', laquo: '«', raquo: '»', rlm: '', lrm: '' };
function eV2FinTxt_(h) {
  return String(h).replace(/<\/(p|li|h\d|tr)>/g, '\n').replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, function (_, n) { return String.fromCodePoint(+n); }).replace(/&#x([0-9a-f]+);/gi, function (_, n) { return String.fromCodePoint(parseInt(n, 16)); })
    .replace(/&([a-z]+);/g, function (m, n) { return n === 'amp' ? '&' : (V2_FIN_ENT[n] != null ? V2_FIN_ENT[n] : m); })
    .replace(/[ \t]+\n/g, '\n').replace(/\n{2,}/g, '\n').trim();
}
/** نفس finParse_ بتاع البوابة: الخانات + فقرات الوصف (بالتنسيق واللينكات) */
function eV2FinParse_(html) {
  var css = {};
  (html.match(/<style[^>]*>([\s\S]*?)<\/style>/) || ['', ''])[1].replace(/\.(c\d+)\{([^}]*)\}/g, function (_, c, b) { css[c] = b; return ''; });
  var body = html.replace(/^[\s\S]*?<body[^>]*>/, '').replace(/<\/body>[\s\S]*$/, '');
  var F = {}, desc = [], sec = '', label = '', m, re = /<table[\s\S]*?<\/table>|<p[^>]*>[\s\S]*?<\/p>|<h\d[^>]*>[\s\S]*?<\/h\d>/g;
  while ((m = re.exec(body))) {
    var b = m[0];
    if (/^<table/.test(b)) {
      var rows = b.match(/<tr[\s\S]*?<\/tr>/g) || [];
      if (sec === 'data') rows.forEach(function (tr) { var td = tr.match(/<td[\s\S]*?<\/td>/g) || []; if (td.length >= 2) { var k = V2_FIN_LBL[eV2FinTxt_(td[0])]; if (k) F[k] = eV2FinTxt_(td[1]); } });
      else if (sec === 'desc' && !desc.length) {
        (b.match(/<(p|li)[^>]*>[\s\S]*?<\/(p|li)>/g) || []).forEach(function (p) {
          var t = eV2FinTxt_(p), cls = (p.match(/class="([^"]*)"/g) || []).join(' '), st = '';
          (cls.match(/c\d+/g) || []).forEach(function (c) { st += css[c] || ''; });
          var links = []; p.replace(/<a [^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, function (_, u, x) { u = u.replace(/&amp;/g, '&'); var q = u.match(/[?&]q=([^&]+)/); links.push({ w: eV2FinTxt_(x), u: q && /google\.com\/url/.test(u) ? decodeURIComponent(q[1]) : u }); return ''; });
          desc.push({ t: t, b: /font-weight:\s*700/.test(st) ? 1 : 0, c: ((st.match(/(?:^|;)color:\s*(#[0-9a-fA-F]{3,6})/) || [])[1]) || '', li: /^<li/.test(p) ? 1 : 0, l: links });
        });
      }
      else if (sec === 'tags' && F.tags == null) F.tags = eV2FinTxt_(b);
      else { var k = V2_FIN_LBL[label]; if (k && F[k] == null) F[k] = eV2FinTxt_(b); }
      label = ''; continue;
    }
    var t = eV2FinTxt_(b); if (!t) continue;
    var s = t.match(/^([1-5])️⃣/); if (s) { sec = V2_FIN_SEC[s[1]]; label = ''; continue; }
    label = t;
  }
  return { f: F, desc: desc };
}
function eV2FinalTab_(P, force) {
  var wait = P.filter(function (p) { return eV2TeamDone_(p) && !/معتمد|مرفوض/.test(String(p.approve || '')) && (p.chr || {}).finalDoc; });
  var old = eGet_('tabs_v2/abu_final'), prev = {}; try { prev = old && old.json ? (JSON.parse(old.json).items || {}) : {}; } catch (e) {}
  var items = {}, changed = false, t0 = Date.now();
  wait.forEach(function (p) {
    var id = p.chr.finalDoc, sig = id + '|' + (p.chr.finalAt || '');
    if (!force && prev[p.sku] && prev[p.sku].sig === sig) { items[p.sku] = prev[p.sku]; return; }
    if (Date.now() - t0 > 60000) { if (prev[p.sku]) items[p.sku] = prev[p.sku]; return; }
    try {
      var r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + id + '/export?mimeType=text%2Fhtml', { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
      if (r.getResponseCode() !== 200) throw new Error('export ' + r.getResponseCode());
      var x = eV2FinParse_(r.getContentText());
      items[p.sku] = { sku: p.sku, name: p.pname || p.name, cat: p.cat, doc: id, f: x.f, desc: x.desc, sig: sig, at: new Date().toISOString() }; changed = true;
    } catch (e) { if (prev[p.sku]) items[p.sku] = prev[p.sku]; }
  });
  if (Object.keys(prev).sort().join() !== Object.keys(items).sort().join()) changed = true;
  if (changed || !old) ePut_('tabs_v2/abu_final', { json: JSON.stringify({ key: 'abu_final', roles: ['abuali'], items: items, v2: true }), roles: ['abuali'], updated: new Date().toISOString() });
  return Object.keys(items).length;
}

/** 🪞 مرايات الطلبات والتسعير (من غير الملف النهائي) */
function eV2ReqTabs_(P, Q) {
  return { abu_reqs: eV2AbuReqs_(Q, P), abd_reqs: eV2AbdReqs_(Q), chr_reqs: eV2ChrReqs2_(Q), abu_price: eV2AbuPrice_(Q, P) };
}

/* =====================================================================
 * ✏️ تعديلات الطلبات والتسعير والاعتماد ← عمليات v2
 * ===================================================================== */
function eV2Sig_(t, row) {   // نفس rowSig في التطبيق: خانات 🔒 كود الطلب / SKU
  return t.head.map(function (h, j) { return /كود الطلب|SKU/.test(h) && /^🔒/.test(h) ? j : -1; }).filter(function (j) { return j >= 0; })
    .map(function (j) { var x = row.c[j]; return String((Array.isArray(x) ? x[0] : x) == null ? '' : (Array.isArray(x) ? x[0] : x)).trim(); });
}
function eV2CellV_(x) { return String((Array.isArray(x) ? x[0] : x) == null ? '' : (Array.isArray(x) ? x[0] : x)); }
/** تعديل على تاب طلبات/تسعير/اعتماد. بيرجّع null لو التاب مش من دول */
function eV2ApplyReqEdit_(e, role) {
  var tab = e.tab, v = String(e.value == null ? '' : e.value), J = null; try { J = JSON.parse(v); } catch (err) {}
  var job = function (kind, val, sku) { return eV2Run_({ kind: kind, sku: sku || '', req: (val && val.req) || '', val: typeof val === 'string' ? val : JSON.stringify(val || {}), by: e.by }); };
  var NEED = { abu_reqs: 'abuali', abu_price: 'abuali', abu_final: 'abuali', abd_reqs: 'abdullah', chr_reqs: 'christina' }[tab];
  if (!NEED) return null;
  if (role !== NEED && role !== 'admin') return { ok: false, msg: 'مش من صلاحيتك' };

  /* ---- تعديلات من غير صف (row 0): طلب جديد / منتج جديد / اقتراحات / الملف النهائي ---- */
  if (Number(e.row) === 0) {
    if (!J) return { ok: false, msg: 'التعديل ده مش مفهوم' };
    if (tab === 'abu_reqs') return eV2Res_(job('req_new', { name: J.name, main: J.main, sub: J.sub, sub2: J.sub2, notes: J.notes }), 'req');
    if (tab === 'abu_price') { var o = { req: J.code || J.req }; ['name', 'weight', 'cost', 'before', 'after', 'ship', 'gender', 'top', 'heart', 'base'].forEach(function (k) { if (J[k] != null && String(J[k]).trim()) o[k] = J[k]; }); return eV2Res_(job('prod_new', o), 'req'); }
    if (tab === 'abd_reqs') {
      var q = eV2Req_(J.code || J.req), cur = ((q.abd || {}).items || []).slice();
      if (J.items) cur = cur.concat(J.items.map(function (x) { return { o: x.offer != null ? x.offer : x.o, l: x.link != null ? x.link : x.l, n: x.name != null ? x.name : x.n }; }));
      var val = { req: q.code, items: cur }; if (J.d != null) val.noteDesc = J.d; if (J.s != null) val.noteSeo = J.s;
      var r1 = job('abd_items', val); if (J.done) r1 = job('abd_done', { req: q.code }); return eV2Res_(r1, 'req');
    }
    if (tab === 'chr_reqs') {
      var qc = eV2Req_(J.code || J.req), ch = qc.chr || {};
      var comps = (ch.comps || []).concat(J.comps || []).filter(function (u, i, a) { return a.indexOf(u) === i; });
      var have = (ch.kws || []).map(function (k) { return k.w; }), kws = (ch.kws || []).concat((J.kws || []).filter(function (w) { return have.indexOf(String(w.w || w)) === -1; }).map(function (w) { return typeof w === 'string' ? { w: w, type: '', intent: '' } : w; }));
      var r2 = job('chr_reqs', { req: qc.code, comps: comps, kws: kws }); if (J.done) r2 = job('chr_done', { req: qc.code }); return eV2Res_(r2, 'req');
    }
    if (tab === 'abu_final') return eV2FinEdit_(J, e.by);
    return { ok: false, msg: 'التعديل ده مش مفهوم' };
  }

  /* ---- تعديل على خانة في صف: الصف لازم يكون هو هو (الكود/SKU) ---- */
  var M = eV2MirrorRow_(tab, e.row); if (!M) return { ok: false, msg: 'الصف مش موجود — حدّث الصفحة' };
  var t = M.t, row = M.r, x = row.x || {}, i = (t.colIdx || []).indexOf(Number(e.col)), h = i >= 0 ? t.head[i] : '';
  var sig = []; try { sig = JSON.parse(e.sig || '[]') || []; } catch (err) {}
  var now = eV2Sig_(t, row); if (sig.length && !sig.every(function (s, j) { return j >= now.length || String(s == null ? '' : s).trim() === now[j]; })) return { ok: false, msg: 'الصف اتحرك (حد عدّل قبلك) — حدّث الصفحة وجرب تاني' };
  if (!x.k || x.k === 'grp') return { ok: false, msg: 'ده صف عنوان القسم' };
  var q2 = eV2Req_(x.req);

  if (tab === 'abu_reqs') {
    if (x.k !== 'req') return { ok: false, msg: 'الخانة دي مقفولة' };
    var F = [[/ابحث عن/, 'name'], [/القسم الرئيسي/, 'main'], [/^✏️ الفرعي/, 'sub'], [/فرعي الفرعي/, 'sub2'], [/^✏️ ملاحظات/, 'notes']].filter(function (f) { return f[0].test(h); })[0];
    if (!F) return { ok: false, msg: 'الخانة دي مقفولة' };
    var m = {}; m[F[1]] = v;
    if (/main|sub/.test(F[1])) {
      if (v2List_('v2_products').some(function (p) { return p.req === q2.code; })) return { ok: false, msg: 'الطلب اتعمل منه منتجات — القسم مينفعش يتغيّر' };
      var nq = Object.assign({}, q2, m), path = [nq.main, nq.sub, nq.sub2].filter(String).join(' › ');
      if (eV2Cfg_().cats.some(function (c) { return c.path === path; })) m.path = path;   // لسه بيختار (الرئيسي قبل الفرعي) ← المسار يتحدّث لما يكمل
    }
    eMergeP_('v2_requests/' + q2.code, m); return { ok: true, msg: '', touched: 'req' };
  }
  if (tab === 'abd_reqs') {
    var a = q2.abd || {}, it = (a.items || []).slice();
    if (x.k === 'req') {
      if (/الحالة/.test(h)) { if (v === 'تم') return eV2Res_(job('abd_done', { req: q2.code }), 'req'); eMergeP_('v2_requests/' + q2.code, { 'abd.status': v }); return { ok: true, msg: '', touched: 'req' }; }
      if (/مقترحات على الوصف/.test(h)) return eV2Res_(job('abd_items', { req: q2.code, items: it, noteDesc: v }), 'req');
      if (/مقترحات على السيو/.test(h)) return eV2Res_(job('abd_items', { req: q2.code, items: it, noteSeo: v }), 'req');
      if (/ضيف منتج/.test(h)) return { ok: true, msg: '', touched: '' };   // فيه صف فاضي دايماً في الآخر
      return { ok: false, msg: 'الخانة دي مقفولة' };
    }
    var k = /اسم العرض/.test(h) ? 'o' : /لينك العرض/.test(h) ? 'l' : /الاسم المقترح/.test(h) ? 'n' : '';
    if (!k) return { ok: false, msg: 'الخانة دي مقفولة' };
    if (String(e.old == null ? '' : e.old) !== String(((it[x.i] || {})[k]) || '')) return { ok: false, msg: 'الخانة اتغيّرت قبلك — حدّث الصفحة وشوفها تاني' };   // بنقارن بالبيانات نفسها (مش المراية) عشان الترتيب ممكن يكون اتزحلق
    var y = Object.assign({ o: '', l: '', n: '' }, it[x.i] || {}); y[k] = v;
    if (k === 'l' && v && !eV2Url_(v)) return { ok: false, msg: 'اللينك لازم يبدأ بـ https://' };
    if (x.i < it.length) it[x.i] = y; else it.push(y);
    return eV2Res_(job('abd_items', { req: q2.code, items: it }), 'req');
  }
  if (tab === 'chr_reqs') {
    var c = q2.chr || {}, cp = (c.comps || []).slice(), kw = (c.kws || []).map(function (z) { return Object.assign({}, z); });
    if (x.k === 'req') {
      if (/الحالة/.test(h)) { if (v === 'تم') return eV2Res_(job('chr_done', { req: q2.code }), 'req'); eMergeP_('v2_requests/' + q2.code, { 'chr.status': v }); return { ok: true, msg: '', touched: 'req' }; }
      if (/ضيف صف/.test(h)) return { ok: true, msg: '', touched: '' };
      return { ok: false, msg: 'الخانة دي مقفولة' };
    }
    var curV = /لينك المنافس/.test(h) ? cp[x.i] : /الكلمات المفتاحية/.test(h) ? (kw[x.i] || {}).w : /نوع الكلمة/.test(h) ? (kw[x.i] || {}).type : /نية البحث/.test(h) ? (kw[x.i] || {}).intent : '';
    if (String(e.old == null ? '' : e.old) !== String(curV || '')) return { ok: false, msg: 'الخانة اتغيّرت قبلك — حدّث الصفحة وشوفها تاني' };
    if (/لينك المنافس/.test(h)) {
      if (v && !eV2Url_(v)) return { ok: false, msg: 'لينك المنافس لازم يبدأ بـ https://' };
      if (x.i < cp.length) { if (v) cp[x.i] = v; else cp.splice(x.i, 1); } else if (v) cp.push(v);
    } else if (/الكلمات المفتاحية/.test(h)) {
      var ws = v.split(/\s*[\n,،;]\s*/).map(function (w) { return w.trim(); }).filter(String), base = kw[x.i] || { type: '', intent: '' };
      var add = ws.map(function (w, j) { return { w: w, type: j ? '' : base.type || '', intent: j ? '' : base.intent || '' }; });
      if (x.i < kw.length) kw.splice.apply(kw, [x.i, 1].concat(add)); else kw = kw.concat(add);
    } else if (/نوع الكلمة|نية البحث/.test(h)) {
      if (x.i >= kw.length) return { ok: false, msg: 'اكتبي الكلمة الأول' };
      kw[x.i][/نوع/.test(h) ? 'type' : 'intent'] = v;
    } else return { ok: false, msg: 'الخانة دي مقفولة' };
    return eV2Res_(job('chr_reqs', { req: q2.code, comps: cp, kws: kw }), 'req');
  }
  if (tab === 'abu_price') {
    if (/^🗑️ امسح/.test(h)) {
      if (/^DEL:طلب/.test(v)) { if (x.k !== 'req') return { ok: false, msg: 'ده مش صف الطلب' }; if (!eV2CanDel_(e.by)) return { ok: false, msg: 'المسح للأدمن بس' }; return eV2Res_(job('delete_req', { req: q2.code }, q2.code), 'all'); }
      if (/^DEL:منتج/.test(v)) {
        if (x.k === 'item') { var its = (q2.items || []).filter(function (z) { return z.id !== x.item; }); eMergeP_('v2_requests/' + q2.code, { items: its }); return { ok: true, msg: '', touched: 'req' }; }
        if (x.k === 'prod') { if (!eV2CanDel_(e.by)) return { ok: false, msg: 'المسح للأدمن بس' }; return eV2Res_(job('delete', {}, x.sku), 'all'); }
      }
      return { ok: true, msg: '', touched: '' };
    }
    if (x.k === 'req') {
      if (V2_PF.name.test(h) && /ضيف منتج دلوقتي/.test(v)) return eV2Res_(job('prod_new', { req: q2.code }), 'req');
      return { ok: false, msg: 'ده صف الطلب — ضيف المنتج من «💰 منتج جديد لطلب»' };
    }
    if (x.k === 'item' && !x.item) return { ok: false, msg: 'البند ده لسه من غير رقم — حدّث الصفحة بعد دقيقة' };
    var fk = Object.keys(V2_PF).filter(function (z) { return V2_PF[z].test(h); })[0];
    if (fk) { var pv = {}; pv[fk] = v; if (x.k === 'item') { pv.req = q2.code; pv.item = x.item; return eV2Res_(job('price', pv), 'req'); } return eV2Res_(job('price', pv, x.sku), 'prod'); }
    if (x.k !== 'prod') return { ok: false, msg: 'كمّل بيانات المنتج الأول (الاسم والوزن والأسعار)' };
    var p = v2Doc_('v2_products/' + encodeURIComponent(x.sku));
    if (/جاهز للمرحلة الأولى/.test(h)) { if (v === 'TRUE' || /^TRUE\|/.test(v)) return eV2Res_(job('stage', {}, x.sku), 'prod'); return { ok: false, msg: 'المنتج نزل للفريق خلاص — مينفعش يرجع' }; }
    if (/الاعتماد النهائي/.test(h)) return eV2Res_(job('approve', { approve: v, note: (p || {}).approveNote || '' }, x.sku), 'prod');
    if (/^✏️ ملاحظات$/.test(h)) { eMergeP_('v2_products/' + encodeURIComponent(x.sku), { approveNote: v.slice(0, 2000) }); return { ok: true, msg: '', touched: 'prod' }; }
    if (/وزن تاني/.test(h)) {
      if (v !== 'TRUE') return { ok: true, msg: '', touched: '' };
      return eV2Res_(job('prod_new', { req: q2.code, name: p.name, ship: p.ship, gender: p.gender, top: (p.notes || {}).top, heart: (p.notes || {}).heart, base: (p.notes || {}).base, weightOf: x.sku }), 'req');
    }
    if (/الأوزان دي/.test(h)) { eMergeP_('v2_products/' + encodeURIComponent(x.sku), { weights: v }); return { ok: true, msg: '', touched: 'prod' }; }
    return { ok: false, msg: 'الخانة دي مقفولة' };
  }
  return { ok: false, msg: 'الخانة دي مقفولة' };
}
/** نتيجة عملية ← {ok, msg, touched} */
function eV2Res_(out, touched) {
  var s = typeof out === 'string' ? out : '', warn = /^⚠️/.test(s), bad = !!s && !warn && ['ok', 'same', 'updated'].indexOf(s) === -1;   // ⚠️ = اتحفظ بس فيه ناقص
  return { ok: !bad, msg: bad || warn ? s : '', touched: touched, out: out };
}

/** ✏️ تعديل أبو علي على الملف النهائي: البيانات والسيو بتتعدّل في مصدرها، والملف النهائي يتعمل تاني */
var V2_FIN_SEO = { title: '1', url: '2', mdesc: '3', tags: '4', alt: '5', schema: '6' };
function eV2FinEdit_(d, by) {
  var sku = String(d.sku || ''), path = 'v2_products/' + encodeURIComponent(sku), p = v2Doc_(path); if (!p) return { ok: false, msg: 'المنتج مش موجود' };
  eV2Guard_(p, sku);
  if (!(p.chr || {}).finalDoc) return { ok: false, msg: 'الملف النهائي للمنتج ده مش موجود — حدّث الصفحة' };
  var k = String(d.k || ''), v = String(d.v == null ? '' : d.v);
  if (k === 'desc') return { ok: false, msg: 'الوصف بيتعدّل من ملف الوصف (عليا) — وبعدين كرستينا تعلّم «تم النهائي» تاني' };
  if (k === 'sku' || k === 'subtitle') return { ok: false, msg: k === 'sku' ? 'الـ SKU مبيتغيّرش' : 'العنوان الفرعي بيتاخد من الوزن — عدّل الوزن في التسعير' };
  if (V2_FIN_SEO[k]) {
    var s = Object.assign({}, (p.chr || {}).seo || {}); s[V2_FIN_SEO[k]] = v; eMergeP_(path, { 'chr.seo': s });
    var w = eV2SeoWrite(sku, (function () { var o = {}; o[V2_FIN_SEO[k]] = v; return o; })());
    if (w && w.errs && w.errs.length) return { ok: false, msg: w.errs.join(' • ') };
    var warn = w && !w.ok ? '⚠️ اتعدّل — بس تشيك السيو بقى فيه حاجة مش ✅ (شوفها في ملف السيو)' : '';
  } else {
    var warn = '';
    var map = { name: 'name', price: 'before', sale: 'after', cost: 'cost', ship: 'ship' }; if (!map[k]) return { ok: false, msg: 'الخانة دي مش معروفة' };
    var pv = {}; pv[map[k]] = v; var r = eV2Run_({ kind: 'price', sku: sku, val: JSON.stringify(pv), by: by });
    if (typeof r === 'string' && /^⛔/.test(r)) return { ok: false, msg: r };
  }
  var f = eV2BuildFinal(sku, true); if (typeof f === 'string' && /^(⛔|⚠️|لسه)/.test(f)) return { ok: false, msg: f };
  return { ok: true, msg: warn, touched: 'final' };
}
