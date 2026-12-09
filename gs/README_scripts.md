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
