
/* =====================================================================
 * 🪞 v2: «مرايات» بنفس شكل اللي التطبيق بيقراه النهارده — بس من البيانات الجديدة
 *  board_v2/products (ملخص البوابة) + tabs_v2/<key> (تابات الشيتات)
 *  الشكل (العناوين، العرض، الألوان، القوايم) بيتنسخ من المراية القديمة، والصفوف بتتبني من v2
 *  التطبيق (وضع v2 للأدمن) بيقرا من هنا ويكتب في v2_edits
 * ===================================================================== */
var V2_COPY_TABS = ['abu_vid', 'aly_vid', 'ahm_vid', 'mona_vid'];   // 🎬 الفيديو لسه من شيتاته   // لسه بتتنسخ زي ما هي (الفيديو بعدين)

/** شكل التاب (العناوين/الألوان/القوايم + أول 40 صف عشان الستايلات) — من المراية القديمة، ومتخزن في الكاش 6 ساعات (قراية المراية كلها كانت بتاخد ثواني) */
function eV2Tpl_(key) {
  var memo = eV2Tpl_.m = eV2Tpl_.m || {}; if (memo[key]) return JSON.parse(memo[key]);
  var c = CacheService.getScriptCache(), hit = c.get('V2TPL:' + key); if (hit) { memo[key] = hit; return JSON.parse(hit); }
  var t = eGet_('tabs/' + key); if (!t) return null;
  var j = JSON.parse(t.json); if (j.rows) j.rows = j.rows.slice(0, 40);
  var js = JSON.stringify(j); memo[key] = js; if (js.length < 95000) { try { c.put('V2TPL:' + key, js, 21600); } catch (e) {} }
  return j;
}
function eV2Lnk_(id, kind) { if (!id) return ''; var u = kind === 'folder' ? 'https://drive.google.com/drive/folders/' + id : 'https://docs.google.com/document/d/' + id + '/edit'; return [u, u]; }
function eV2Txt_(v) { return v == null ? '' : String(v); }
function eV2Fix2_(v) { return typeof v === 'number' ? v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : eV2Txt_(v); }   // زي عرض الشيت (1,150.00)
/** ستايل صف بيانات من المراية القديمة (أول صف فيه SKU/كود) */
function eV2Style_(t, re) { var r = (t.rows || []).filter(function (x) { return re.test(String((x.c || [])[0] || '')); })[0]; return r ? r.s : ''; }
function eV2Put_(key, t, rows) {
  var o = {}; Object.keys(t).forEach(function (k) { if (k !== 'rows') o[k] = t[k]; });
  o.rows = rows; o.v2 = true;
  var j = JSON.stringify(o), h = eV2Same_('tabs_v2/' + key, j); if (h === true) return rows.length;   // ⚡ مااتغيرش ← مفيش كتابة
  ePut_('tabs_v2/' + key, { json: j, roles: t.roles || [], updated: new Date().toISOString() }); h();   // البصمة بتتسجل بعد ما الكتابة تنجح
  eV2PushCheck_(key, o);   // 📲 الشغل زاد ← إشعار
  return rows.length;
}
/** ⚡ نفس المحتوى اللي اتكتب آخر مرة؟ (بصمة في الكاش 6 ساعات) — لو لأ بيسجّل البصمة الجديدة */
function eV2Same_(path, json) {   // true = نفس اللي اتكتب • غير كده دالة تسجّل البصمة (بعد الكتابة)
  var c = CacheService.getScriptCache(), k = 'V2H:' + path, h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, json, Utilities.Charset.UTF_8));
  if (c.get(k) === h) return true; return function () { c.put(k, h, 21600); };
}
function eV2Notes_(p) { var n = p.notes || {}; return [['المقدمة', n.top], ['القلب', n.heart], ['القاعدة', n.base]].filter(function (x) { return x[1]; }).map(function (x) { return x[0] + ': ' + x[1]; }).join('\n'); }
function eV2Kw_(q) { return (((q || {}).chr || {}).kws || []).map(function (k) { return [k.w, k.type, k.intent].filter(String).join(' — '); }).join('\n'); }
function eV2Comps_(q) { return (((q || {}).chr || {}).comps || []).join('\n'); }
function eV2AbdTxt_(q) { return (((q || {}).abd || {}).items || []).map(function (x) { return '🔹 ' + (x.n || '') + ' ← ' + (x.o || '') + (x.l ? ' | ' + x.l : ''); }).join('\n'); }

/* ---- «دورك؟» لكل واحد (نفس قواعد الشيتات: ✔️/↳/⏳/مستني = مش دوره) ---- */
function eV2Ready_(p) { var c = p.chr || {}, b = p.abd || {}, d = p.din || {}, h = p.ahm || {}, a = p.aly || {}; return a.status === 'تم' && !!c.final && b.review === 'موافق' && d.status === 'تم' && h.status === 'تم'; }
function eV2Todo_(role, p, q) {
  var a = p.aly || {}, c = p.chr || {}, b = p.abd || {}, d = p.din || {}, h = p.ahm || {}, ap = String(p.approve || '');
  if (role === 'aly') return a.status === 'تم' ? '✔️ خلصت' : !p.stage ? '⏳ مستني أبو علي (🚀)' : !(((q || {}).chr || {}).kws || []).length ? '⏳ مستني الكلمات من كرستينا' : '✅ دورك';
  if (role === 'chr') {
    if (/معتمد/.test(ap)) return '✔️ خلصت المنتج — معتمد ✅';
    if (c.final) return b.review === 'موافق' ? '✔️ خلصت المنتج — معتمد ✅' : '✔️ خلصت المنتج';
    if (!p.stage) return '⏳ مستني أبو علي (🚀)';
    if (c.descChanged && !(c.links || []).length) return '🔁 دورك: عليا عدّلت الوصف — راجعيه وحطي اللينكات';
    if (b.review === 'مطلوب تعديل' && c.status !== 'جاهز لمراجعة عبدالله') return '📝 دورك: تعديلات عبدالله';
    if (c.status === 'جاهز لمراجعة عبدالله') return b.review === 'موافق' ? (c.descDoc ? '🔗 دورك: هيبري الوصف وعلّمي «تم النهائي»' : '⏳ مستني الوصف من عليا') : '⏳ عند عبدالله';
    return '✅ دورك: السيو';
  }
  if (role === 'abd') return b.review ? '✔️ خلصت' : (c.status === 'جاهز لمراجعة عبدالله') ? '✅ راجع — ولو محتاج تعديل اكتبه في خانته (اختياري)' : '⏳ كرستينا لسه شغالة';
  if (role === 'din') return (d.exists === 'لا' && !d.link && d.status === 'تم' && /معتمد/.test(ap)) ? '🔗 حطي اللينك بعد ما المنتج يتضاف' : d.status === 'تم' ? '✔️ خلصت' : !p.stage ? '⏳ مستني أبو علي (🚀)' : '✅ دورك';
  if (role === 'ahm') return h.status === 'تم' ? '✔️ خلصت' : !p.stage ? '⏳ مستني أبو علي (🚀)' : '✅ دورك';
  return '';
}

/* ---- تابات المنتجات (صف لكل منتج) ---- */
function eV2ProdTab_(key, role, P, Q, cellOf) {
  var t = eV2Tpl_(key); if (!t) return 0;
  var st = eV2Style_(t, /^[A-Z][a-z]{2,3}_\d{3}$/), r = 3;
  var rows = P.map(function (p) { var q = Q[p.req] || {}; return { r: r++, c: t.head.map(function (h) { return cellOf(h, p, q, eV2Todo_(role, p, q)); }), s: st, h: 0 }; });
  return eV2Put_(key, t, rows);
}
function eV2CellAly_(h, p, q, todo) {
  var a = p.aly || {};
  if (/SKU/.test(h)) return p.sku; if (/اسم المنتج/.test(h)) return p.pname || p.name; if (/دورك/.test(h)) return todo; if (/كود الطلب/.test(h)) return p.req;
  if (/القسم/.test(h)) return p.cat; if (/الوزن/.test(h)) return eV2Txt_(p.weight); if (/قبل الخصم/.test(h)) return eV2Fix2_(p.before); if (/السعر على المتجر/.test(h)) return eV2Fix2_(p.after);
  if (/شحن/.test(h)) return eV2Txt_(p.ship); if (/اقتراحات عبدالله/.test(h)) return eV2AbdTxt_(q); if (/الكلمات المفتاحية/.test(h)) return eV2Kw_(q); if (/المنافسين/.test(h)) return eV2Comps_(q);
  if (/إنشاء ملف الوصف/.test(h)) return a.doc ? 'TRUE' : 'FALSE'; if (/النوتات/.test(h)) return eV2Notes_(p); if (/لينك ملف الوصف/.test(h)) return eV2Lnk_(a.doc); if (/الحالة/.test(h)) return eV2Txt_(a.status);
  return '';
}
function eV2CellChr_(h, p, q, todo) {
  var c = p.chr || {};
  if (/SKU/.test(h)) return p.sku; if (/اسم المنتج/.test(h)) return p.pname || p.name; if (/القسم/.test(h)) return p.cat; if (/دورك/.test(h)) return todo;
  if (/إنشاء ملف السيو/.test(h)) return c.doc ? 'TRUE' : 'FALSE'; if (/لينك ملف السيو/.test(h)) return eV2Lnk_(c.doc);
  if (/^✏️ الحالة/.test(h)) return c.descChanged && !(c.links || []).length && c.status !== 'تم' ? '🔁 الوصف اتعدّل' : eV2Txt_(c.status);
  if (/ملف الصفحة الجاهز/.test(h)) return eV2Lnk_(c.finalDoc);
  if (/النوتات/.test(h)) return eV2Notes_(p); if (/ملف الوصف/.test(h)) return eV2Lnk_(c.descDoc); if (/تم النهائي/.test(h)) return c.final ? 'TRUE' : 'FALSE'; if (/مراجعة عبدالله/.test(h)) return eV2Txt_((p.abd || {}).review); if (/ملاحظات عبدالله/.test(h)) return eV2Txt_((p.abd || {}).note);
  return '';
}
var V2_SEO_LBL = [[/عنوان الصفحة/, '1', 'title'], [/رابط الصفحة/, '2', 'url'], [/وصف الصفحة/, '3', 'desc'], [/الوسوم/, '4', 'tags'], [/Alt/, '5', 'alt'], [/السكيما/, '6', 'schema']];
function eV2CellAbd_(h, p, q, todo) {
  var c = p.chr || {}, b = p.abd || {}, s = c.seo || {}, e = b.edits || {};
  if (/SKU/.test(h)) return p.sku; if (/اسم المنتج/.test(h)) return p.pname || p.name; if (/القسم/.test(h)) return p.cat; if (/دورك/.test(h)) return todo;
  if (/ملف السيو/.test(h)) return c.doc ? ['📄 افتح ملف السيو', 'https://docs.google.com/document/d/' + c.doc + '/edit'] : '';
  if (/حالة كرستينا/.test(h)) return eV2Txt_(c.status); if (/مراجعتك/.test(h)) return eV2Txt_(b.review); if (/ملاحظاتك لكرستينا/.test(h)) return eV2Txt_(b.note);
  for (var i = 0; i < V2_SEO_LBL.length; i++) if (V2_SEO_LBL[i][0].test(h)) return /تعديلك/.test(h) ? eV2Txt_(e[V2_SEO_LBL[i][2]]) : eV2Txt_(s[V2_SEO_LBL[i][1]]);
  return '';
}
function eV2CellDin_(h, p, q, todo) {
  var d = p.din || {};
  if (/SKU/.test(h)) return p.sku; if (/اسم المنتج/.test(h)) return p.pname || p.name; if (/دورك/.test(h)) return todo; if (/موجود على المتجر/.test(h)) return eV2Txt_(d.exists);
  if (/رابط المنتج/.test(h)) return d.link ? [d.link, d.link] : ''; if (/التقييم/.test(h)) return eV2Txt_(d.rating); if (/القرار/.test(h)) return eV2Txt_(d.decision || (p.legacy || {}).decision || (d.exists === 'نعم' ? 'تعديل المنتج الحالي' : d.exists === 'لا' ? 'إضافة منتج جديد' : '')); if (/الحالة/.test(h)) return eV2Txt_(d.status);
  return '';
}
function eV2CellAhm_(h, p, q, todo) {
  var m = p.ahm || {};
  if (/SKU/.test(h)) return p.sku; if (/اسم المنتج/.test(h)) return p.pname || p.name; if (/دورك/.test(h)) return todo; if (/اعمل فولدر/.test(h)) return m.folder ? 'TRUE' : 'FALSE';
  if (/لينك فولدر/.test(h)) return eV2Lnk_(m.folder, 'folder'); if (/عدد الصور/.test(h)) return m.count == null ? '' : String(m.count); if (/الحالة/.test(h)) return eV2Txt_(m.status);
  return '';
}

/* ---- فورم عليا وكرستينا (aly_doc / chr_doc): نفس صفوف appDocRows_ / appSeoRows_ ---- */
function eV2DocTabs_(P, Q) {
  var ta = eV2Tpl_('aly_doc'), tc = eV2Tpl_('chr_doc'), ra = [], rc = [], r1 = 3, r2 = 3, F = eV2SeoFields_();
  P.forEach(function (p) {
    if (/معتمد|مرفوض/.test(String(p.approve || ''))) return;
    var a = p.aly || {}, c = p.chr || {}, nm = p.pname || p.name, q = Q[p.req] || {};
    (a.form || []).forEach(function (f) { ra.push({ r: r1++, c: [p.sku, String(f.n), f.key, f.type === 'كتابة' ? eV2Txt_((a.fields || {})[f.n]) : (/^📏/.test(f.key) ? eV2Txt_(a.check) : ''), eV2Txt_(f.hint), f.type, nm], s: '', h: 0 }); });
    if (c.doc) {
      var kws = (((q.chr || {}).kws) || []).map(function (k) { return k.w; }).join('\n');
      rc.push({ r: r2++, c: [p.sku, '0', '🔑 الكلمات المفتاحية', kws, 'كل كلمة في سطر (أو بينهم ،) — بتتحدّث للطلب كله والتشيك يتحسب تاني', 'كتابة', nm], s: '', h: 0 });
      F.forEach(function (f, i) { rc.push({ r: r2++, c: [p.sku, String(i + 1), f[1], eV2Txt_((c.seo || {})[String(i + 1)]), f[2], 'كتابة', nm], s: '', h: 0 }); });
      rc.push({ r: r2++, c: [p.sku, '9', '📏 التشيك', eV2Txt_(c.check), 'لما كله يبقى ✅ ينفع يروح لعبدالله', 'قفل', nm], s: '', h: 0 });
      if (c.descDoc) {
        rc.push({ r: r2++, c: [p.sku, '20', '🔗 هيبرة الوصف', '', '', 'عنوان', nm], s: '', h: 0 });
        rc.push({ r: r2++, c: [p.sku, '21', '📝 الوصف (من عليا)', eV2Txt_(c.descText), 'ده النص اللي بتتحط فيه اللينكات', 'قفل', nm], s: '', h: 0 });
        rc.push({ r: r2++, c: [p.sku, '22', '🔗 اللينكات اللي اتحطت (' + (c.links || []).length + ')', JSON.stringify(c.links || []), 'لازم لينك واحد على الأقل قبل «تم النهائي»', 'قفل', nm], s: '', h: 0 });
        rc.push({ r: r2++, c: [p.sku, '23', '🔗 هيبرة جديدة', '', 'حددي الكلمة في الوصف وحطي اللينك — أو اكتبي: الكلمة = الرابط', 'كتابة', nm], s: '', h: 0 });
      }
    }
  });
  return { aly: ta ? eV2Put_('aly_doc', ta, ra) : 0, chr: tc ? eV2Put_('chr_doc', tc, rc) : 0 };
}
/** نص ملف الهيبرة (للمراية) — بيتقرا مرة ويتخزن */
function eV2DescText_(P) {
  var n = 0, C = LegacyChr(), t0 = Date.now();
  P.forEach(function (p) {
    var c = p.chr || {}; if (!c.descDoc || c.descText || Date.now() - t0 > 120000) return;
    try { var L = C.hyperLinks_(c.descDoc); c.descText = L.full; eMergeP_('v2_products/' + encodeURIComponent(p.sku), { 'chr.descText': L.full }); n++; } catch (e) {}
  });
  return n;
}

/* ---- ملخص البوابة (board_v2/products) بنفس شكل board/products ---- */
function eV2Where_(p) {
  if (/معتمد/.test(String(p.approve || ''))) return '✅ معتمد';
  if (eV2Ready_(p)) return '⏳ أبو علي (الاعتماد)';
  var w = [], a = p.aly || {}, c = p.chr || {}, b = p.abd || {}, d = p.din || {}, h = p.ahm || {};
  if (!p.stage) return '⏳ أبو علي (🚀)';
  if (a.status !== 'تم') w.push('عليا'); if (!c.final) w.push(c.status === 'جاهز لمراجعة عبدالله' && !b.review ? 'عبدالله' : 'كرستينا');
  if (d.status !== 'تم') w.push('رحاب'); if (h.status !== 'تم') w.push('أحمد');
  return '⏳ مستني: ' + w.join('، ');
}
function eV2Board_(P, Q, old) {
  var reqs = Object.keys(Q).sort().map(function (code) {
    var q = Q[code], n = P.filter(function (p) { return p.req === code; }).length, ab = (q.abd || {}).status === 'تم', ch = (q.chr || {}).status === 'تم';
    var nh = null; try { nh = eV2NotesMatch_(q, P, Q); } catch (e) {}
    return { code: code, name: q.name, path: q.path, notes: q.notes || '', nh: nh, abd: ab ? '✅ خلص' : ((q.abd || {}).status || '⏳ لسه'), chr: ch ? '✅ خلص' : ((q.chr || {}).status || '⏳ لسه'), count: String(n),
      stage: !ab ? '⏳ مستني عبدالله' : !ch ? '⏳ مستني كرستينا' : n ? '✅ اتعمل منه ' + n + ' منتج' : '📥 دورك: سعّر الاقتراحات في التسعير', links: {} };
  });
  var prods = P.map(function (p) {
    var a = p.aly || {}, c = p.chr || {}, b = p.abd || {}, d = p.din || {}, h = p.ahm || {};
    var o = { sku: p.sku, name: p.pname || p.name, req: p.req, cat: p.cat, weight: eV2Txt_(p.weight), cost: eV2Fix2_(p.cost), before: eV2Fix2_(p.before), price: eV2Fix2_(p.after), ship: eV2Txt_(p.ship),
      profit: eV2Fix2_(p.profit), seoSt: c.final ? 'تم' : eV2Txt_(c.status), review: eV2Txt_(b.review), descSt: eV2Txt_(a.status), exists: eV2Txt_(d.exists), rating: eV2Txt_(d.rating), decision: eV2Txt_(d.decision || (p.legacy || {}).decision || ''),
      dinSt: eV2Txt_(d.status), imgSt: eV2Txt_(h.status), approve: eV2Txt_(p.approve), ready: eV2Ready_(p) ? '✅ جاهز' : '⏳ لسه', where: eV2Where_(p), since: p.at || p.importedAt || '',
      links: { seoDoc: c.doc ? 'https://docs.google.com/document/d/' + c.doc + '/edit' : '', descDoc: a.doc ? 'https://docs.google.com/document/d/' + a.doc + '/edit' : '',
        images: (h.folder || p.folder) ? 'https://drive.google.com/drive/folders/' + (h.folder || p.folder) : '', store: eV2Txt_(d.link), final: c.finalDoc ? 'https://docs.google.com/open?id=' + c.finalDoc : '' } };
    if (p.gender) o.gender = p.gender;
    return o;
  });
  var cfg = eV2Cfg_().cats.filter(function (c) { return c.active; });
  var j = { requests: reqs, products: prods, files: (old && old.files) || {}, cats: cfg.map(function (c) { return c.path; }), pfx: cfg.map(function (c) { return [c.path, c.prefix]; }) };
  var js = JSON.stringify(j), hb = eV2Same_('board_v2/products', js); if (hb !== true) { ePut_('board_v2/products', { json: js, nReq: reqs.length, nProd: prods.length, updated: new Date().toISOString() }); hb(); }
  return { req: reqs.length, prod: prods.length };
}

/** 🪞 كل المرايات من v2 */
function eV2Mirrors() {
  var t0 = Date.now(), PL = v2List_('v2_products').sort(function (a, b) { return String(a.sku).localeCompare(String(b.sku)); }), Q = {};
  v2List_('v2_requests').forEach(function (q) { Q[q.code] = q; });
  var out = {};
  out.descText = eV2DescText_(PL);
  var old = eGet_('board/products'); old = old ? JSON.parse(old.json) : null;
  out.board = eV2Board_(PL, Q, old);
  out.aly_prod = eV2ProdTab_('aly_prod', 'aly', PL, Q, eV2CellAly_);
  out.chr_seo = eV2ProdTab_('chr_seo', 'chr', PL, Q, eV2CellChr_);
  out.abd_seo = eV2ProdTab_('abd_seo', 'abd', PL, Q, eV2CellAbd_);
  out.din_prod = eV2ProdTab_('din_prod', 'din', PL, Q, eV2CellDin_);
  out.ahm_prod = eV2ProdTab_('ahm_prod', 'ahm', PL, Q, eV2CellAhm_);
  out.docs = eV2DocTabs_(PL, Q);
  out.reqs = eV2ReqTabs_(PL, Q); out.abu_final = eV2FinalTab_(PL, true); out.abu_rule = eV2RuleTab_(); out.draft = eV2DraftTab_(PL, Q); eV2SideDocs_();
  V2_COPY_TABS.forEach(function (k) {   // لسه بتتنسخ زي ما هي (الفيديو والمسودات)
    var t = eGet_('tabs/' + k); if (t) { t.updated = new Date().toISOString(); ePut_('tabs_v2/' + k, t); out[k] = 'copy'; }
  });
  var bt = eGet_('board/tabs'); if (bt) ePut_('board_v2/tabs', bt);
  out.sec = Math.round((Date.now() - t0) / 1000);
  Logger.log(JSON.stringify(out)); return out;
}
function eV2ImportMirrors() { eV2Import(); return eV2Mirrors(); }

/** خانات السيو الست (نفس appSeoFields_ في كود كرستينا — من غير ما نحمّل الكود كله) */
function eV2SeoFields_() {
  var c = eV2SeoFields_.c; if (c) return c;
  try { var p = PropertiesService.getScriptProperties(), j = p.getProperty('V2_SEO_FIELDS'); if (j) return (eV2SeoFields_.c = JSON.parse(j)); c = LegacyChr().appSeoFields_(); p.setProperty('V2_SEO_FIELDS', JSON.stringify(c)); return (eV2SeoFields_.c = c); } catch (e) { return LegacyChr().appSeoFields_(); }
}
function eV2TimeQuick() { var t = Date.now(); eV2MirrorsQuick(); Logger.log('quick ' + (Date.now() - t) + 'ms'); }
