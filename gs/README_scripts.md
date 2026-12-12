# أكواد الشيتات (Apps Script) — بتتفتح من حساب time.marketing2030 (u/1)
- ABU  (أبو علي):  1ThUqCG8c5OZ3_OTgEsLaX8oprLMw0WFLHDcZQAUftrPiQGtEcvq-rxu6
- ABD  (عبدالله):  1j7F5YY7lGex-ZtzY2-B3ZP0uKXSQB0Egbwqb1NJhB1-Jap1qqY-Dy-sI
- CHR  (كرستينا):  1Pc67bkG1Pr5GsY0JR_qdnGO5CUJGz43yBoiLfyt8OT9wt6Lbxn5ANtwD
- ALY  (عليا):     1s59g1fOSLGcWlshsjfna_e7EicT5VZQmw3FqbUTIxoBAyqnRZZYeJEuR
- AHM  (أحمد):     1Uu5YquxSZES2093vvP8c2X573l2JLzuJOnZ-2wcP4-qqf9YzyZwJUqU1
- DIN  (رحاب):     1hbbpXZgVW-wKqJ5a5P2L4wWcEQbb_1W6epkokjlV04FAyi5w90MdgbK0
- البوابة (لوحة الطلبات): 1XRrSZ3aLEx64TpPQvXg4MUBo31mAvZw7HrXiBE_rFrVFic9c-PvQXDoX
الفتح: https://script.google.com/u/1/home/projects/<ID>/edit
لو احتجت ID جديد: من HTML الشيت (/spreadsheets/d/<id>/edit) خد «macros/u/1/start?mid=ACjPJv…» وافتح https://script.google.com/macros/start?mid=<mid> ← الـ redirect فيه /d/<scriptId>/
CHR وALY نفس الكود (CONFIGS بالـ spreadsheet id): createFiles_ / buildOutput_ / buildFinal_ / appInbox …
- المحرك الجديد (التطبيق هو الأساس): 1OVATcoJt8TOrGKVz6tTPshgwSbpFrhE4CsGKNpx1MX9strIWTLBWiD4i — «محرك تطبيق المنتجات»

## قواعد Firestore (اتنشرت 9 ديسمبر 11:42)
- edits: tab push / note_ack / view لأي حد في الفريق، note لأبو علي وأبو فهد (قبل كده كانت بتترفض لغير الإدارة لأن مفيش tabs/<tab>)
- requests/{code}، products/{sku} (+ log): قراية وكتابة للفريق (updatedBy = الإيميل)، المسح للإدارة وأبو علي
- الخطة: Spark plan (50K قراية / 20K كتابة في اليوم) — خلي الـ listeners على وثائق مجمّعة

## المحرك (9 ديسمبر)
- sync.txt: الشيتات ← requests/products كل 5 دقايق (updateMask — «app» مبيتمسحش)
- docs.txt: eMakeDocs(sku) فولدر + وصف + سيو + pic من بيانات التطبيق (اتجرّب على Tst_001)
- sku.txt: eNewSku(cat, dry) بنفس قاعدة أبو علي (Prf_007 / Dhn_009 / Oud_035 وقت التجربة)
- ctx.txt: كود الشيتات بيشتغل من المحرك بشيت «فعّال» (E_SA / E_LS)
- tick.txt: eTick (بدل تريجرات الشيتات بعد القلب) + eApplyEdits_ + eCutover(on) + eBackup كل ليلة 3 الفجر (فولدر «🗄️ باك أب التطبيق»)
- الأكواد المنسوخة جوه المحرك: LegacyAbu / LegacyDocs (عليا) / LegacyChr / LegacyAbd / LegacyAhm — رحاب ملهاش كود
- تريجرات الشيتات اللي هتتقفل يوم القلب: ABU appInbox, syncSuggestions, onEditInstallable, teamToggleOnEdit×2 • CHR refreshSeoChecks, chrSync, onEditInstallable • ALY refreshDescs, onEditInstallable • ABD syncRequests, onEditInstallable • AHM onEditInstallable

## محاولة القلب — 9 ديسمبر 5:40م (اترجعت 5:52م)
- اتقفلت تريجرات الوقت (ABU appInbox+syncSuggestions، CHR refreshSeoChecks+chrSync، ALY refreshDescs، ABD syncRequests) والمحرك اشتغل.
- أول تعديل وقع: كود الشيتات بيستخدم PropertiesService.getDocumentProperties() ← في المحرك (مش مربوط بشيت) = null.
- اترجع كل حاجة: التريجرات اتعملت تاني بنفس المواعيد، E_MODE=sheets، ENGINE_APP=0 في البوابة. مفيش تعديل للفريق ضاع (اتشيك).
- قبل القلب الجاي: نقل Document Properties بتاعة كل شيت للمحرك (E_PS proxy لكل ملف) + تجربة على نسخة.
- eDin (كل 5 دقايق) بينسخ قايمة المنتجات لشيت رحاب (بدل IMPORTRANGE اللي علق عند Prf_006). eSync التريجر بتاعه اتشال (eTick بيعملها بعد القلب).

## 🚪 أبواب الشيتات (9 ديسمبر 6:30م) — بدل القلب
- doPost في أبو علي/كرستينا/عليا (gs/door.txt) — Web App «أنا فقط»، بيتنفذ بحساب time.marketing2030.
- البوابة (portalEdits) بتبعت تعديلات ABU/CHR/ALY للباب على طول بتوكن ScriptApp.getOAuthToken() — لو الباب وقع أو «الملف مشغول» ← الطابور القديم «_من_التطبيق» زي الأول.
- الروابط في Script Properties بتاعة البوابة: DOOR_ABU / DOOR_CHR / DOOR_ALY. لإيقاف الأبواب: DOOR_OFF=1.
- لو اتعدّل كود doPost لازم «إدارة عمليات النشر ← تعديل ← إصدار جديد» علشان الباب ياخد الكود الجديد (الكود العادي appApply_ بياخده على طول؟ لا — الويب آب بيشغّل نسخة النشر).
- قياس: طلب جديد من التطبيق اتسجل في 22 ثانية (كان 1.5–3 دقايق).

## 9 ديسمبر — بعد التجربة الكاملة التانية (الأبواب)
- التطبيق v97: خانات الوصف/السيو بتتبعت على طول من غير طابور (docBusy=false) + إعادة تلقائية لو «الصف اتحرك».
- عليا (live): appDocsPush_ بيحفظ «اتقرا امتى» بالـ id مش الـ SKU (SKU اتعاد استخدامه كان بيعرض الملف القديم) + باب عليا اتنشر v3.
- عليا (live): refreshDescs_ ميزانيته 45 ثانية بدل 4 دقايق (القفل بيتساب بسرعة للتطبيق) + DOOR_WAIT (cache) بيوقّف اللفة.
- اللوحة (live): portalTabs_(fast) — التشغيلة اللي بعد تعديل بتحدّث تابات الملف اللي اتعدّل بس (كانت بتلف على كل الملفات لحد 5 دقايق)،
  وforce قبل pend في الترتيب، وPORTAL_FORCE مبيتمسحش للي لسه pending أو اللي اتضاف أثناء التشغيلة.
- اللوحة (live): DEPS_ = { CHR: [ABD, ABU], ABD: [CHR], ALY: [CHR, ABU], AHM: [ABU], DIN: [ABU] } — ملفات IMPORTRANGE مراياتها بتتابع.
- اللوحة (live): portalTab_ بيقرا القيم بس الأول (Values.get A1:AN600) ويحدد آخر صف فيه كلام، وبعدين يطلب الألوان/اللينكات للصفوف دي بس
  (كان بيطلبها لـ 500 صف معادلات فاضية): abd_seo من 25ث لـ 3.7ث، chr_seo من 17ث لـ 3.4ث. din_prod لسه ~20ث (الملف نفسه بطيء ~10ث لأي قراية).
- المحرك (live): eDinSync_ بينسخ كمان «_الاعتماد»!A (من أبو علي P) وعمود I وزن أساسي (من R) قيم ثابتة — الـ IMPORTRANGE بتاعهم كانت بتعلق «Loading...» وتبوّظ عمود «دورك» عند رحاب.
  + اتشال dbg قديم في المحرك كان بيعيد عمل تريجر eDin.

## 11 ديسمبر — ⚡ الدور يوصل أسرع (تحسين رقم 1، نسخة آمنة)
- التطبيق v98: بدل ما يستنى الشيت المجمّع (IMPORTRANGE ورا IMPORTRANGE)، بيبص على مراية شيت صاحب الخطوة نفسه (اللي بتتحدّث أول ما التعديل يتأكد):
  - عبدالله: حالة كرستينا من chr_seo ← «راجع سيو كرستينا» يظهر على طول.
  - كرستينا: مراجعة عبدالله (موافق / مطلوب تعديل + الملاحظة) من abd_seo.
  - أبو علي: «② الفريق خلّص» لما عليا + كرستينا + رحاب + أحمد = «تم» في مراياتهم (نفس شرط ✅ جاهز في ملف المتابعة). الأوزان التانية (↳) بتستنى الشيت عادي.
- اللوحة: أدوار التابات: abd_seo += christina، chr_seo += abdullah/abuali، aly_prod/ahm_prod/din_prod += abuali. التوقيع بقى فيه الأدوار (v5) علشان التغيير يتكتب.
- 12 ديسمبر — باب عليا v4 (live): appDocWrite_ بقى بيفتح ملف الوصف مرة واحدة ويحفظه مرة واحدة لكل الخانات اللي جاية في نفس النداء (_DW)،
  والقفل بيتاخد مرة واحدة؛ لو الحفظ فشل الخانات بتاعته بترجع 'retry' للطابور.
- تجربة سرعة كاملة (REQ-047، اتمسحت): كرستينا «جاهز» ← ظهرت عند عبدالله في 29ث (كانت ~8 دقايق). رحاب «تم» ← اعتماد أبو علي ظهر في 96ث.
  لسه بطيء: طلب جديد ← يوصل لشيت عبدالله/كرستينا (~4–5 دقايق، تريجر 5 دقايق)، فورم الوصف بعد إنشاء الملف (~2.5 دقيقة)، خانات الوصف (~1–1.5 دقيقة).
- وضع الليل (2–8 الصبح) بيوقف تعديلات التطبيق — للتجربة: NIGHT_OFF (اتشال بعد التجربة).

## 12 ديسمبر (2) — «اشتغل على كله»: السرعة اللي فاضلة
- **طلب جديد ← عبدالله/كرستينا**: كان 4–5 دقايق (صف الطلب الجديد بينزل بعد صف 500 برا مدى IMPORTRANGE). دلوقتي:
  - ABD `abuSrc_` و CHR `importNow_(…, toEnd)` بيقروا شيت أبو علي مباشرة لحد آخر صف.
  - تريجر `syncRequests` (ABD) و `chrSync` (CHR) كل دقيقة، وفيه **باب ABD** (`DOOR_ABD`) والبوابة بتخبط على باب الملف اللي بعده (`poke` + `POKE_UNTIL` 3 دقايق).
  - المقاس: أبو علي ~65ث، عبدالله ~75ث، كرستينا ~90ث.
- **أقفال**: قفل الملف (DocumentLock) كان ماسكه تشغيلات تقيلة طويلة (syncSuggestions لحد 360ث، refreshDescs كل دقيقة لحد 45ث)، فالباب كان بيستنى 30–60ث ويفشل ← «الملف مشغول» ← طابور قديم.
  - **ABU**: `docLock_()` (جوه الباب `_INDOOR` = من غير انتظار؛ برا الباب قفل الملف + قفل السكريبت). الباب بيعمل `syncSuggestions_(true)` = نسخة خفيفة (بلوك التسعير للطلب اللي اتقفل بس) جوه قفل السكريبت؛ الترتيب والتنضيف التقيل للتريجر (5 دقايق). إضافة صف الطلب في التريجر بقفل السكريبت (ميتعملش مرتين).
  - **ALY/CHR**: `appDocWrite_` جوه الباب من غير قفل الملف؛ `refreshDescs_` بياخد قفل السكريبت **لكل ملف دوكس لوحده** (tryLock 500) بدل التشغيلة كلها ← الباب بيعدّي. ALY: `DOOR_WAIT` قبل قفل الباب (40ث). CHR: `docLock_()` + `_INDOOR` حوالين `chrSync` في الباب.
  - أبواب: ABU v5، CHR v5، ALY v5، ABD v3.
- **البوابة (المرايات)**: `portalTab_` كان بيفتح الملف بـ `openById` + `getSheets` لكل تاب (~40ث في ملفات أبو علي/كرستينا). دلوقتي اسم التاب من الكاش (`GIDN:` 6 ساعات، Sheets API)، والملف بيتفتح بس لو محتاجين قايمة (`DVR:` كاش 10 دقايق). abu_price 42ث ← 4–7ث، abu_reqs 44ث ← 4–7ث، chr_reqs 42ث ← 6–11ث. اللوج فيه مراحل الوقت `(name vals fmt)`.
  - ترتيب التحديث: الملف اللي اتكتب فيه (`PORTAL_FORCE`=2) قبل الملفات اللي بتاخد منه (=1).
- **تطبيق v100**: `peOf()` — تحذير تعديل قديم على صف اتمسح واتعمل مكانه منتج تاني (SKU مختلف) ميظهرش على المنتج الجديد.
- مقاسات التجربة REQ-052 بعد التصليح: 🚀 ≤ 31ث، خانة الوصف ✓ اتحفظ ≤ 40ث (كانت ~4 دقايق).
- تنضيف: REQ-048..052 + Prf_013 اتمسحوا بـ `deleteRequest_` (بعد تشيك الاسم «🧪 تجربة السرعة … هتتمسح»).
- **مراجعة تانية (12/12 11:10)**: غلطة في نسخة `syncSuggestions_(light)` — `T0`/`tick` كانوا جوه `if (!light)` ← تريجر الـ 5 دقايق كان بيقع عند `tick('stage')` من 10:03 لـ 11:08 (🚀 كان شغال، بس بلوكات الطلبات والترتيب لأ). اتصلحت (برا الـ if) وتشغيلة 11:13 خلصت سليمة (274ث، عوّضت اللي فات). باب أبو علي مكانش متأثر (المسار الخفيف مبينادهمش).
- البوابة: لو اسم تاب اتغير والاسم القديم في كاش `GIDN:` ← بيمسح الكاش ويجيب الاسم الجديد ويجرب تاني.
- فشل 10:54 في كل المشاريع (ALY/ABD/البوابة) = «خطأ في الخادم» من جوجل، مش من الكود.
