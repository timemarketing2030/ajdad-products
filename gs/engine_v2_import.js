/* =====================================================================
 * 🔄 القلب — المرحلة 2 (16/12): الداتا كلها في التطبيق بشكل نضيف
 *  eV2Import() ← بيقرا الشيتات الست (نفس eBuild_) ويكتب v2_requests/{code} و v2_products/{sku}
 *  مجموعات جديدة: السيستم الشغال مبيقراش منها ومبيتأثرش بيها.
 *  eV2Check() ← مقارنة العدد وكل خانة بالشيتات (التقرير في board/v2_check)
 * ===================================================================== */
function v2Get_(o, re) {   // أول عنوان يطابق ← القيمة
  if (!o || !o.v) return '';
  var ks = Object.keys(o.v); for (var i = 0; i < ks.length; i++) if (re.test(ks[i])) return String(o.v[ks[i]]).trim();
  return '';
}
function v2Link_(o, re) {
  if (!o || !o.l) return '';
  var ks = Object.keys(o.l); for (var i = 0; i < ks.length; i++) if (re.test(ks[i])) return String(o.l[ks[i]]).trim();
  return '';
}
function v2Bool_(x) { return String(x).toUpperCase() === 'TRUE'; }
function v2Num_(x) { var n = parseFloat(String(x).replace(/[^\d.\-]/g, '')); return isNaN(n) ? null : n; }
function v2DocId_(u) { var m = String(u || '').match(/(?:\/d\/|[?&]id=|folders\/)([\w-]{20,})/); return m ? m[1] : ''; }

/** صفوف تاب متجمّعة بكود الطلب (لكل الصفوف مش آخر واحد) */
function v2ReqRows_(key) {
  var t = E_TABS.filter(function (x) { return x.key === key; })[0] || { key: key, file: 'CHR', gid: 3 };
  var d = eReadTab_(t), out = {};
  var hC = d.head.filter(function (h) { return /كود الطلب/.test(h); })[0];
  d.rows.forEach(function (row) {
    var code = hC ? String(row.v[hC] || '').trim() : '';
    if (!/^REQ-\d+$/.test(code)) return;
    (out[code] = out[code] || []).push({ row: row.r, v: row.v, l: row.l });
  });
  return out;
}

function v2Request_(code, q, chrRows) {
  var a = q.src.abu_reqs || {}, abd = q.src.abd_reqs || [], chr = chrRows || [];
  var r = {
    code: code,
    name: v2Get_(a, /ابحث عن/),
    main: v2Get_(a, /القسم الرئيسي/), sub: v2Get_(a, /^✏️ الفرعي/), sub2: v2Get_(a, /فرعي الفرعي/),
    notes: v2Get_(a, /^✏️ ملاحظات أبو علي/),
    abd: { status: '', items: [], noteDesc: '', noteSeo: '' },
    chr: { status: '', comps: [], kws: [] },
    items: [],   // منتجات في التسعير لسه من غير SKU
    legacy: { abdSt: v2Get_(a, /حالة عبدالله/), chrSt: v2Get_(a, /حالة كرستينا/), count: v2Get_(a, /المنتجات اللي اتعملت/), todo: v2Get_(a, /المطلوب منك/) },
    row: { abu_reqs: a.row || null }
  };
  r.path = [r.main, r.sub, r.sub2].filter(String).join(' › ');
  abd.forEach(function (x) {
    var type = v2Get_(x, /^نوع$/) || v2Get_(x, /نوع/);
    var st = v2Get_(x, /الحالة/); if (st) r.abd.status = st;
    var nd = v2Get_(x, /مقترحات على الوصف/), ns = v2Get_(x, /مقترحات على السيو/);
    if (nd) r.abd.noteDesc = nd; if (ns) r.abd.noteSeo = ns;
    var offer = v2Get_(x, /اسم العرض/), link = v2Link_(x, /لينك العرض/) || v2Get_(x, /لينك العرض/), nm = v2Get_(x, /الاسم المقترح/);
    if (!/^https?:\/\//.test(link)) link = '';   // صف الطلب فيه «📦 لسه مفيش اقتراحات…» مش لينك
    if (/^(📦|⇅)/.test(offer)) offer = '';
    if ((offer || link || nm) && type !== 'طلب') r.abd.items.push({ o: offer, l: link, n: nm });
  });
  chr.forEach(function (x) {
    var st = v2Get_(x, /الحالة/); if (st) r.chr.status = st;
    var comp = v2Link_(x, /لينك المنافس/) || v2Get_(x, /لينك المنافس/);
    if (comp && /^https?:\/\//.test(comp)) r.chr.comps.push(comp);   // صف الطلب نفسه فيه «⇅ افتح/اقفل» مش لينك
    var kw = v2Get_(x, /الكلمات المفتاحية/);
    if (kw && !/^🏁|•/.test(kw)) kw.split(/[\n،,]/).map(function (w) { return w.trim(); }).filter(String).forEach(function (w) {   // صف الطلب فيه ملخص «🏁 5 منافس • 🔑 5 كلمة» مش كلمات
      r.chr.kws.push({ w: w, type: v2Get_(x, /نوع الكلمة/), intent: v2Get_(x, /نية البحث/) });
    });
  });
  (q.src.abu_items || []).forEach(function (x) {
    var nm = v2Get_(x, /^✏️ اسم المنتج/); if (!nm || v2Get_(x, /SKU/)) return;   // اللي خد SKU بقى منتج
    if (/ضيف منتج|افتح\/اقفل|^📦/.test(nm + '|' + v2Get_(x, /^✏️ الوزن/) + '|' + v2Get_(x, /^✏️ التكلفة/))) return;   // صف عنوان الطلب في التسعير مش منتج
    r.items.push({ id: 'i_' + code + '_' + x.row, row: x.row, name: nm, weight: v2Get_(x, /^✏️ الوزن/), cost: v2Get_(x, /^✏️ التكلفة/), before: v2Get_(x, /^✏️ السعر قبل/), after: v2Get_(x, /^✏️ السعر بعد/), ship: v2Get_(x, /شحن مجاني/) });
  });
  return r;
}

function v2Product_(sku, p) {
  var s = p.src || {}, pr = s.abu_price || {}, al = s.aly_prod || {}, cs = s.chr_seo || {}, ab = s.abd_seo || {}, ah = s.ahm_prod || {}, dn = s.din_prod || {};
  var o = {
    sku: sku, req: p.req || v2Get_(pr, /كود الطلب/) || v2Get_(al, /كود الطلب/),
    name: v2Get_(pr, /^✏️ اسم المنتج/), pname: v2Get_(pr, /^🔒 اسم المنتج/) || v2Get_(al, /اسم المنتج/),
    cat: v2Get_(al, /القسم/) || v2Get_(cs, /القسم/) || v2Get_(ab, /القسم/),
    weight: v2Get_(pr, /^✏️ الوزن/), cost: v2Num_(v2Get_(pr, /^✏️ التكلفة/)), before: v2Num_(v2Get_(pr, /^✏️ السعر قبل/)), after: v2Num_(v2Get_(pr, /^✏️ السعر بعد/)),
    ship: v2Get_(pr, /شحن مجاني/), gender: v2Get_(pr, /الجنس/),
    notes: { top: v2Get_(pr, /الافتتاحية/), heart: v2Get_(pr, /🌸 القلب/), base: v2Get_(pr, /🌸 القاعدة/) },
    profit: v2Num_(v2Get_(pr, /صافي الربح/)),
    abuNoteDesc: v2Get_(pr, /ملاحظات أبو علي على الوصف/), abuNoteSeo: v2Get_(pr, /ملاحظات أبو علي على السيو/),
    stage: v2Bool_(v2Get_(pr, /جاهز للمرحلة الأولى/)),
    weights: v2Get_(pr, /الأوزان دي/), weightOf: (v2Get_(al, /وزن تاني من/) || '').replace(/^.*وزن تاني من\s*/, '').replace(/\s*—.*$/, ''),
    approve: v2Get_(pr, /الاعتماد النهائي/), approveNote: v2Get_(pr, /^✏️ ملاحظات$/),
    aly: { make: v2Bool_(v2Get_(al, /إنشاء ملف الوصف/)), doc: v2DocId_(v2Link_(al, /لينك ملف الوصف/)), status: v2Get_(al, /^✏️ الحالة/) },
    chr: { make: v2Bool_(v2Get_(cs, /إنشاء ملف السيو/)), doc: v2DocId_(v2Link_(cs, /لينك ملف السيو/)), status: v2Get_(cs, /^✏️ الحالة/),
           final: v2Bool_(v2Get_(cs, /تم النهائي/)), finalDoc: v2DocId_(v2Link_(cs, /ملف الصفحة الجاهز/)),
           descDoc: v2DocId_(v2Link_(cs, /ملف الوصف/) || v2Get_(cs, /ملف الوصف/)) },
    abd: { review: v2Get_(ab, /^✏️ مراجعتك/), note: v2Get_(ab, /ملاحظاتك لكرستينا/),
           seo: { title: v2Get_(ab, /^🔒 عنوان الصفحة/), url: v2Get_(ab, /^🔒 رابط الصفحة/), desc: v2Get_(ab, /^🔒 وصف الصفحة/), tags: v2Get_(ab, /^🔒 الوسوم/), alt: v2Get_(ab, /^🔒 Alt/), schema: v2Get_(ab, /^🔒 السكيما/) },
           edits: { title: v2Get_(ab, /تعديلك: عنوان/), url: v2Get_(ab, /تعديلك: رابط/), desc: v2Get_(ab, /تعديلك: وصف/), tags: v2Get_(ab, /تعديلك: الوسوم/), alt: v2Get_(ab, /تعديلك: Alt/), schema: v2Get_(ab, /تعديلك: السكيما/) } },
    ahm: { make: v2Bool_(v2Get_(ah, /اعمل فولدر الصور/)), folder: v2DocId_(v2Link_(ah, /لينك فولدر الصور/)), count: v2Num_(v2Get_(ah, /عدد الصور/)), status: v2Get_(ah, /^✏️ الحالة/) },
    din: { exists: v2Get_(dn, /موجود على المتجر/), link: v2Get_(dn, /رابط المنتج/), rating: v2Get_(dn, /التقييم/), status: v2Get_(dn, /^✏️ الحالة/) },
    legacy: { turnAly: v2Get_(al, /دورك/), turnChr: v2Get_(cs, /دورك/), turnAhm: v2Get_(ah, /دورك/), turnDin: v2Get_(dn, /دورك/), turnAbd: v2Get_(ab, /دورك/), decision: v2Get_(dn, /القرار/), todo: v2Get_(pr, /المطلوب منك/), ready: v2Get_(pr, /جاهز للاعتماد/) },
    row: p.at || {}
  };
  return o;
}

/** ⬆️ الاستيراد: الشيتات ← v2_requests و v2_products (بيتعاد بأمان، بيكتب فوق نفسه بس) */
function eV2Import() {
  if (E_V2_LIVE) throw new Error('⛔ النظام الجديد شغال — السحب من الشيتات اتقفل عشان ميكتبش فوق شغل التطبيق');
  var T0 = Date.now(), B = eBuild_(), chr = v2ReqRows_('chr_reqs'), docs = [], now = new Date().toISOString();
  var codes = Object.keys(B.reqs), skus = Object.keys(B.prods), OLD = {};
  v2List_('v2_products').forEach(function (x) { OLD[x.sku] = x; });
  codes.forEach(function (c) { var r = v2Request_(c, B.reqs[c], chr[c]); r.importedAt = now; docs.push({ path: 'v2_requests/' + c, data: r }); });
  skus.forEach(function (k) { var p = eV2Keep_(v2Product_(k, B.prods[k]), OLD[k]); p.importedAt = now; docs.push({ path: 'v2_products/' + encodeURIComponent(k), data: p }); });
  eCommit_(docs);
  var msg = codes.length + ' طلب • ' + skus.length + ' منتج • ' + Math.round((Date.now() - T0) / 1000) + 'ث';
  ePut_('board/v2', { importedAt: now, requests: codes.length, products: skus.length, msg: msg });
  Logger.log('✓ v2 ' + msg);
  return msg;
}
