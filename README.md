# friction_V24

Cumulative release. Direction-aware Next and setup arrows, English back arrows, Hebrew forward arrows, and mirrored English drawer placement/closed animation. Logical text and border alignment; automatic direction for player-name inputs. Long task/player text and English button labels wrap. Very narrow game controls and admin user rows wrap; modals remain scrollable within the viewport.

Validation: client syntax and mocked DOM integration passed, including language switching; all four translation coverage tests passed. Browser installation was attempted but download access was denied, so mobile/desktop screenshots and visual overflow checks were not possible. Deploy the complete archive and refresh existing tabs to load these layout changes.

# friction_V23

Cumulative release. English review of all 62 built-in tasks and player-facing screens. Revised literal phrasing, gender-neutral English addressing, accessory labels, dynamic durations, accessibility labels, server errors and current-session music messaging. Preview language persists across pages. Surprise dialogs refresh when the language changes. Administration follows the selected account language; editable Hebrew and English fields remain separate. Sign-in emails include both languages. Offline navigation fallback supports the saved language.

Validation: 61 tests passed, including task translation coverage across all nine actor/partner role combinations, static game text and accessibility labels, errors, equipment, administration copy and preview task rendering. Client compilation, mocked DOM integration with language switching and HTTP checks for translation scripts passed. No visual browser inspection was available. Custom task and equipment translations still require an English field; saved administrator/personal overrides are preserved. Existing open cards preserve their saved text until the next draw. Deploy the complete package; this archive does not update the live site automatically.

# friction_V22

Cumulative release. Updated participant setup instructions to explain the spade, heart and combined symbol. Preserves local Assistant font and administrator-only release label.

# friction_V21

Cumulative release. Bundled Assistant variable font (Hebrew and Latin, weights 200–800) in public/fonts with its SIL Open Font License. Game, login, demo and administration load the font locally without Google Fonts. Installed version appears near the top of the administrator panel only. Upload the complete release and redeploy to update an existing installation.

# friction_V20

Cumulative release. Visible release label appears only in the administrator panel footer. Removed the version badge from participant setup. Versioned icon URLs are preserved.

# friction_V19

Cumulative release. Role icon URLs now carry the v19 suffix; symbols remain the approved V18 plain heart and tilted spade. Participant setup shows V19 for deployment verification. Upload the entire release including public/roles and server.mjs.

# friction_V18

Cumulative release. Reduced role symbols to approximately 85% of their V17 size, retaining the same tile size, colours and selection border.

# friction_V17

Cumulative release. Role symbols now use tightly fitted view boxes and one-pixel button padding so the plain heart, tilted spade and combined symbol fill their tiles.

# friction_V16

Cumulative release. Removed the cross and arrow from role symbols. Retained the plain heart, tilted spade, combined pair, and existing colours.

# friction_V15

Cumulative release. Role symbols combine the logo heart with a female cross and a diagonal spade with a male arrow. Combined form pairs both symbols. Role tiles and equipment share the mode selector plum/peach palette. CSS clips the outer raster rim responsible for the line below equipment icons.

# friction_V14

Cumulative release. Participant roles now select grammatical address only. Gender metadata no longer filters missions or chooses partners. Current cards are adapted on output, keeping canonical texts and English translations intact. Shared address formatter supports male, female, and combined singular forms. Stage, mode, equipment, and repetition rules remain in effect.

# friction_V13

Cumulative update including V12 and previous releases. Role selectors now use the logo heart (woman), spade (man), and touching paired symbols (unisex). Plum tiles use a fine light selection border. Equipment silhouettes retain their shapes with a muted rose/plum rendering palette; mission badges match.

# friction_V12

עדכון מצטבר: 11 צלליות שזיף על אריחי שנהב בהירים. חצי תות מוטה, שלושה פירות נפרדים ללא סיווג, ואייקוני אביזרים תואמים. בחירת משתתף מסומנת במסגרת ובנקודה. כולל כל עדכוני V11 וקודמיהם.

# friction_V11

עדכון מצטבר הכולל את כל שינויי V10. סט חדש של 11 אייקונים צבעוניים ועדינים על רקע שקוף. אייקון ללא סיווג: בננה, תות ואפרסק. נוספו אייקונים לנוצה וצעיף ולקרח, במסך האביזרים ובמשימות.

## friction_V10

עדכון בחירת משתתפים: שלוש משבצות אייקונים (man, woman, unisex) מחליפות את הרשימה הנפתחת במשחק ובטעימה, עם סימון בחירה ושמירת ההתאמה. כפתור ההסרה הוא X קטן לצד המשבצות. זהו קובץ מצטבר הכולל את כל העדכונים הקודמים.

עדכון אייקונים: שש התמונות המצורפות מחליפות את האימוג׳י של שמן עיסוי, כיסוי עיניים, צ׳ייסר, צעצועים, שוט וויברטורים, במסך האביזרים ובמשימות. התמונות נשמרו כפי שסופקו, כולל שקיפות.

עדכון מצטבר הכולל את 2.2.10. שם קובץ ההפצה: friction_V10.zip; גרסת החבילה: 10.0.0.

- שלב 1: ניחוש מרקמים וטעמים, בסיבוב השני; דורש כיסוי עיניים.
- שלב 2: מסאז׳ במתנה ועיסוי קרקפת. מי נוגע נשאר בשלב 2.
- שלב 3: בחירת אזור לקבלת מסאז׳ ושתי משימות עיסוי החזה שהיו בשלב 2. הנשיקה האולטימטיבית מותאמת להרכב ופותחת את השלב; היא אינה נשלפת בסיבוב השני. משימת האוננות מוגבלת ל־2 התורים האחרונים בזוג ול־3 התורים האחרונים בהרכבים גדולים יותר, ומקבלת קדימות בתחילת חלון זה.
- משימות המסאז׳ החדשות ניתנות לחזרה עבור משתתפים אחרים; לא חוזרות לאותו משתתף, גם אחרי רענון. נשמר הכלל שלא שולפים מיד את אותה משימה פעמיים ברצף.
- במסאז׳ במתנה, המסאז׳ שלך ומי נוגע נוספה אפשרות לשמן עיסוי, נוצות, צעיפים או כיסוי עיניים. האביזרים הנוספים אינם תנאי לשליפה; במשימת מי נוגע כיסוי העיניים עדיין נדרש. צעיף בתנועה כולל ליטוף בכל הגוף.
- הפתעות: יחיד, כולם, או בחירה אקראית של 2–3 משתתפים ללא כפילות. בהרכב של שלושה, בחירת כל השלושה מסומנת כ״כולם״. כל נבחר בוחר בתורו צ׳ייסר או הסרת פריט; צ׳ייסר מוצג רק אם סומן בציוד. אין דילוג, גם בבקשה ישירה לשרת. החזרת בגד היא אירוע נפרד. ההתקדמות בחלונית נשמרת ברענון. גם בטעימה יש בחירה חלופית במקום כפתור דילוג על הפתעה.
- אייקונים במסך האביזרים ועל המשימות הרלוונטיות עבור הציוד שסומן כזמין; לפריט מותאם ללא אייקון מוצג סמל חלופי. צעיפים ונוצות מוצגים יחד עם שני סמלים.
- קישורי YouTube ישירים לכל חמשת השירים, לצד אפשרויות המוזיקה הקיימות ובקלף המשימה. הקישורים פותחים את YouTube בחלון נפרד.

המשחק המלא עדיין דורש חיבור לאינטרנט גם אחרי הכניסה: השליפה, ההרשאות ושמירת ההתקדמות מתבצעות בשרת. טעינת קובץ מוזיקה מקומי אינה הופכת את המשחק לאופליין. לא נוספה הורדה של מאגר המשימות למכשיר.

התקנה: להעלות את כל תוכן הקובץ לשורש מאגר הפרויקט ולהפעיל פריסה ב־Render. אין שינוי בהגדרות הכניסה, במפתחות או בנתוני Turso. נשמרים המייל וקוד הגישה, הודעת הקשר ותיקון הכפתורים בנייד מ־2.2.10. עריכות אישיות/ניהוליות שמורות ממשיכות לגבור על נוסח ברירת המחדל; קלף שכבר נפתח נשאר כפי שהיה. סדר השלבים החדש נבדק במשחק חדש.

בדיקות: npm test — 54 בדיקות; npm run check — בדיקת תחביר, הגנה על תוכן המאגר ובדיקת שילוב לקוח עם DOM מדומה. לא בוצעה בדיקה חזותית במכשיר אמיתי או פריסה לאתר החי.

## גרסה 2.2.10

הודעת העזרה בכניסה עודכנה ל״עדיין אין גישה? צרו קשר:״ עם קישור לכתובת friction.game.me@gmail.com. גם הנוסח באנגלית עודכן. כל שינויי 2.2.9 כלולים.

## גרסה 2.2.9 — מייל וקוד אישי

זהו מסלול הכניסה שנבחר כעת: AUTH_MODE=access-key. הלקוח מקליד את המייל שאושר בניהול ואת הקוד האישי שנשלח אליו ידנית. השרת בודק התאמה בין שניהם; אין קוד חד־פעמי, שליחת מייל אוטומטית או צורך בדומיין נוסף. המייל אינו נבדק באמצעות הודעה לתיבה.

להפעלה: מעלים את כל תוכן העדכון למאגר ופורסים ב־Render. משאירים AUTH_MODE=access-key; אם שינית אותו ל־email בהכנת גרסה 2.2.8, מחזירים ל־access-key. ADMIN_EMAIL, ADMIN_ACCESS_KEY והגדרות Turso נשארים ללא שינוי. גם המנהלת מזינה את ADMIN_EMAIL לצד קוד המנהלת הקיים.

קודים קיימים שלא בוטלו ממשיכים לפעול עם המייל שאליו הם משויכים. אם מצב email כבר הופעל ומחק קודי לקוחות ישנים, יש להנפיק להם קודים חדשים בניהול. אין שינוי בתוקף הגישה או בהגבלת התחברות אחת פעילה. התחברויות קיימות אינן מנותקות על ידי העדכון; בכל כניסה חדשה נדרשים שני השדות. רווחים בקצות המייל והבדלי אותיות גדולות/קטנות אינם משנים את ההתאמה. ניתן עדיין להעביר את שני הפרטים יחד.

## גרסה 2.2.8 — אימות כתובת המייל

להפעלת ההגנה יש להגדיר AUTH_MODE=email ב־Render. כל עוד AUTH_MODE=access-key נשאר, מסלול הקודים הישן נשאר פעיל. אין להפעיל את המעבר לפני חיבור שירות המייל.

1. מגדירים דומיין בבעלותכם בשירות Resend ומאמתים את רשומות ה־DNS שלו. כתובת Gmail אינה דומיין שניתן לאמת בשירות.
2. ב־Render מוסיפים RESEND_API_KEY (מפתח עם הרשאת שליחה) ו־MAIL_FROM בפורמט FRICTION <login@YOUR-VERIFIED-DOMAIN>. את המפתחות מזינים רק בהגדרות השרת.
3. משאירים ADMIN_ACCESS_KEY, ADMIN_EMAIL ואת הגדרות Turso ללא שינוי. קוד המנהלת מאפשר כניסה דרך כפתור כניסת מנהלת גם במצב מייל.
4. משנים AUTH_MODE ל־email ופורסים את הגרסה. במעבר הראשון מנותקים לקוחות שהתחברו בקוד קבוע והקודים הקבועים שלהם נמחקים. ההרשאות והתקדמות המשחק נשמרות.
5. פותחים גישה למייל הלקוח בניהול ושולחים לו את כתובת האתר. הוא מקליד את המייל ומקבל קוד חד־פעמי בן 8 ספרות, בתוקף לעשר דקות. אין צורך לשלוח לו קוד קבוע.
6. לפני מסירה ללקוחות, בודקים עם תיבת מייל אמיתית שההודעה מתקבלת ושקוד משומש נדחה. בדיקות הפיתוח משתמשות בשירות מייל מדומה; לא נשלח מייל אמיתי במהלך הכנת הגרסה.

כניסה נשמרת באותו דפדפן עד שבעה ימים. בדפדפן אחר, אחרי יציאה, מחיקת עוגיות או פקיעת ההתחברות נדרש אימות חדש. כניסה חדשה מנתקת את הקודמת. ניתן עדיין לשתף בכוונה קוד חד־פעמי; האימות מצמצם שיתוף, לא מבטל אותו לחלוטין. שליחת SMTP קיימת נשארת זמינה בשרת שתומך בה; Render Free חוסם את פורטי SMTP הרגילים ולכן נוסף API של Resend.

מקורות: https://render.com/docs/free ; https://resend.com/docs/api-reference/emails/send-email ; https://resend.com/docs/dashboard/domains/introduction

## גרסה 2.2.7

תיקון כפתורים חתוכים במסך הכנת המשחק בנייד: הגובה מתעדכן לפי השטח הנראה בדפדפן, כולל שינוי גובה בפתיחת מקלדת. השמות והציוד נגללים בנפרד, ושורת הכפתורים מקבלת מקום קבוע ורווח מהקצה התחתון. כל שינויי הגרסאות הקודמות כלולים.

## גרסה 2.2.6

הוסר השם האישי מהנחיית קוד הכניסה בעברית ובאנגלית. הקרדיט בתחתית המסכים הוחלף ב־© FRICTION. הגרסה כוללת את כל שינויי 2.2.5.

## גרסה 2.2.5

נוספו שש משימות: המסאז׳ שלך, מסאז׳ במתנה, מי נוגע?, חילופי בגדים, הנשיקה האולטימטיבית ועיסוי קרקפת. לכל משימה נוסח לזוג, לשני זוגות ולקבוצה, עם תרגום לאנגלית. חילופי הבגדים כוללים תחתונים ונמשכים דקה; בזוג, במשימת מי נוגע, הפרטנר מעסה בכל פעם אזור אחר. בקבוצה של שלושה ניתן לבצע את משימת הזיהוי עם שני המשתתפים האחרים. משימת כיסוי העיניים זמינה רק כשהציוד מסומן. במשימות הבחירה הקלף אינו מציג הוראה סותרת לבחור בשכן מימין או בפרטנר קבוע.

מסאז׳ שלך ומסאז׳ במתנה בשלב 1, סיבוב 2; עיסוי קרקפת בשלב 1, סיבוב 1; מי נוגע והנשיקה בשלב 2; חילופי בגדים בשלב 3. טיימר המשימות החדשות הוא דקה. יש 62 רשומות במאגר, מהן 18 נוסחים לשש המשימות החדשות (שישה נוסחים זמינים בכל מצב משחק). בחירת הטעימה נשארה כפי שהייתה. כל העדכונים הקודמים כלולים.

## גרסה 2.2.4

שלוש משימות הוחלפו במשפט פתיחה, דייט בעשרים שניות ורגע לפני נשיקה. מסלול נוצה קוצר, ומשימת נוצה נוסחה כמגע על כל הגוף בהסכמה. הקוקטייל שלכם וניחוש משקה עברו לשלב 1 (סיבוב 2 וסיבוב 1 בהתאמה). התרגומים והטיימר עודכנו. מספר המשימות נשאר 44, ומזהי המשימות נשמרו כדי שבחירת הטעימה תמשיך לפעול. עריכות אישיות או עריכות שמורות מפאנל הניהול עדיין גוברות על נוסח ברירת המחדל; קלף שכבר נפתח אינו משתנה באמצע.

## גרסה 2.2.3

במשחק המלא: חלוניות להסרת פריט, לצ׳ייסר או באמפ ולבחירה ביניהם. כ־15% מההפתעות הרגילות פונות לכולם; כל אחד מגיב או מדלג בנפרד. ההגרלה מפזרת את ההפתעות בין המשתתפים ומאפשרת מדי פעם חזרה לאותו משתתף, עד שתי הפתעות אישיות רצופות. התור במשימה אינו משתנה. ההפתעות נשמרות ברענון, והחזרת פריט נספרת למשתתף שבחר להסיר. כשציוד הצ׳ייסר אינו מסומן, לא מוצעות אפשרויות צ׳ייסר. הדמו נשאר עם שתי ההפתעות של גרסה 2.2.2.

## גרסה 2.2.2

בטעימה נוספו שתי הפתעות: צ׳ייסר ולאחריו הסרת פריט לבוש, בנקודות משתנות בין המשימות ולמשתתפים שונים. ניתן לדלג על כל הפתעה. התזמון נבחר מחדש בתחילת טעימה, ונשמר גם בהחלפת שפה. גם דילוג על שלב אינו מבטל הפתעה שטרם הוצגה.

# עדכון 2.2.1 — קבוצות ויצירת קשר

- מצב קבוצה תומך ב-3 עד 8 משתתפים במשחק המלא ובטעימה.
- במסך השמות יש בורר עם הוספה והפחתה וכפתור להסרת משתתף מסוים. נשמרים השמות וההתאמות של המשתתפים הנותרים. לא ניתן לרדת מתחת לשלושה בקבוצה.
- יצירת קשר בדמו, במסך הכניסה ובתפריט המשחק מפנה ל-friction.game.me@gmail.com.
- קישור הרכישה ניתן לעריכה בניהול. ברירת המחדל וקישור ברירת המחדל הישן למייל המנהלת הוחלפו במייל הייעודי; קישור HTTPS מותאם נשמר.
- שינוי המשתתפים נעשה בהכנת משחק, לא באמצע משחק פעיל.
- לשינוי חשבון המנהלת: ב-Render בשירות friction-game, ב-Environment, עורכים ADMIN_EMAIL ל-friction.game.me@gmail.com ושומרים ופורסים מחדש. משאירים ADMIN_ACCESS_KEY ללא שינוי ונכנסים מחדש עם קוד המנהלת הקיים. החשבון הישן מאבד הרשאת ניהול; משתמשים אחרים לא נמחקים.
- 32 בדיקות עברו, כולל קבוצה של 3 ושל 4 משתתפים לאורך כל השלבים. בדיקת התצוגה בטלפון עדיין נדרשת אחרי הפריסה.

# FRICTION 2.2 — טעימה, ציוד והפתעות

## העלאת העדכון
1. מחלצים את קובץ העדכון ומעלים את התוכן לשורש המאגר הקיים ב-GitHub. אין ליצור תיקייה נוספת סביב הקבצים.
2. שומרים Commit. ב-Render פותחים את השירות friction-game ובוחרים Manual Deploy ואז Deploy latest commit אם הפריסה לא התחילה אוטומטית.
3. משאירים את משתני הסביבה ואת מסד Turso הקיימים. אין למחוק או ליצור מחדש מסד נתונים.
4. לאחר שהפריסה הצליחה, פותחים את /admin ובוחרים ״ציוד, טעימה והפתעות״. בודקים את שש המשימות שנבחרו ואת קישור הרכישה ושומרים.
5. בודקים /demo בחלון גלישה בסתר ובטלפון, וכן כניסה בקוד למשחק המלא.

## מה נוסף
- /demo פתוח ללא קוד ומציג שתי משימות קבועות מכל שלב. /api/demo מחזיר רק שש משימות אלה, כולל התרגום שלהן. שינוי פרמטרים בכתובת אינו חושף משימות נוספות. כניסה חוזרת מציגה את אותן משימות.
- אפשר לבחור את משימות הטעימה ולשנות את קישור הרכישה בניהול. ברירת המחדל היא פנייה למייל המנהלת דרך mailto, לא חיוב אוטומטי. אפשר להזין קישור HTTPS לתשלום או לוואטסאפ.
- הציוד ניתן להוספה, שינוי שם, שינוי סדר, כיבוי או מחיקה. במשימות ניתן לבחור ציוד נדרש ולהחליף במפורש את הזיהוי האוטומטי. כל הפריטים המסומנים נדרשים. מחיקת פריט המשויך במפורש למשימה נחסמת; אפשר לכבותו.
- אין עוד הוראת הסרת פריט המתווספת אוטומטית לכל תור. נוסחי המשימות המקוריים נשארים ללא שינוי.
- לפני משימה חדשה יכולה להופיע בחירה בין הסרת פריט, צ׳ייסר או דילוג. צ׳ייסר מוצג רק כשהציוד המתאים נבחר. ההפתעה אינה משנה את המשימה.
- ההסתברות לבחירה בשלבים 1–3 היא 30%, 40%, 50%. להחזרה: 0%, 8%, 10%. אפשר לערוך או לאפס בניהול. ההסתברויות הן לכל שליפת קלף חדשה, ולא להחלפת משימה.
- החזרה מוצעת רק למי שסימנו הסרת פריט. כאשר הוסר רק פריט אחד, אפשר להחזירו; אחרת ההנחיה היא להחזיר פריט שאינו האחרון. המערכת סופרת בחירות, לא מזהה בפועל אילו בגדים הוסרו.
- רענון שומר חלונית פתוחה; בחירה כפולה נחסמת לפי גרסת המצב. כל בחירה ניתנת לדילוג. כללים אלה אינם חלים על הטעימה הקצרה, המציגה את שש המשימות בלבד.
- נשמרו תיקון המובייל ועריכת משימות אישית לחשבון, לצד עריכת המשימות הכללית למנהלת.
- טבלאות settings ו-personal_overrides נוצרות אוטומטית בלי מחיקת נתונים קיימים. הגדרות, חשבונות וקודים נשמרים ב-Turso. בחירת ציוד מתעדכנת בטעינה מחדש; פריטים שכובו לא ישמשו בשליפות הבאות גם במשחק קיים.

## אימות
`npm test` — 29 בדיקות עברו: הרשאות, CSRF, תוקף, שמירה, הפרדת חשבונות, חשיפת שש משימות בלבד, הגדרות, סינון ציוד ובחירות הפתעה.
`npm run check` — קומפילציית סקריפטים ואתחול המשחק ושחזור קלף/חלונית בסביבת DOM מדומה.
לא התאפשרה בדיקה חזותית בדפדפן בסביבת ההכנה. יש לבדוק בטלפון לאחר הפריסה, במיוחד טיימר, חלונית הבחירה והכפתורים בתחתית.

---

# FRICTION / PlayMe — עריכה אישית v2.1

המשחק משתמש ב־Render Free להפעלת השרת ובמסד נתונים חיצוני של Turso מסוג **libSQL**. המשתמשים, ההרשאות, ההתקדמות ועריכות המשימות נשמרים ב־Turso. אין העתק מקומי של מסד הענן, ואין מעבר שקט למסד זמני אם הענן אינו זמין.

הגרסה כוללת אפשרות כניסה בקוד גישה אישי שאת שולחת ללקוח. זו כניסה בקוד חוזר, לא קוד חד־פעמי ולא אימות בעלות על המייל. המייל משמש לזיהוי הלקוח אצלך. זו אפשרות לפיילוט שאינה דורשת שירות משלוח דואר. מצב המייל המקורי נשמר כאפשרות נפרדת ולא הוסב לספק מייל חדש.

כל 44 המשימות, כללי המשחק, ההרכבים והמוזיקה הקיימים נשמרו ללא שינוי. בנק המשימות נשמר בשרת. משתמש עם גישה פעילה יכול לראות ולערוך את נוסחי המשימות בעורך האישי, ולכן יכול גם להעתיק אותם. אין חיבור תשלום אוטומטי.

## עדכון התקנה קיימת

בתפריט המשחק נוספה ״עריכת משימות למשחק שלי״. אפשר לערוך נוסח וטיימר ולשחזר את המקור. העריכות נשמרות בחשבון המשתמש בלבד, גם למשחקים הבאים. השינויים חלים בהגרלות הבאות; קלף פתוח אינו משתנה.

העלו את תוכן החבילה ל־GitHub במקום הקבצים הקיימים. אין לשנות מפתחות או ליצור מסד חדש. הטבלה הנוספת נוצרת אוטומטית. לאחר הפריסה בדקו שעריכה בחשבון אחד אינה מופיעה בחשבון אחר.

## התקנה חדשה

הקוד לא הועלה על ידי העוזרת ל־GitHub ולא נפרס לאינטרנט. יש להחליף את הקבצים בפרויקט PlayMe, ליצור מסד Turso ולמלא את ההגדרות ב־Render. לא נוצרו עבורך חשבונות, סיסמאות או מפתחות פעילים.

## 1. עדכון GitHub

חלצי את ZIP והעלי את כל **תוכן** התיקייה friction-online לפרויקט הפרטי einav-gal/PlayMe באמצעות Add file → Upload files. אשרי Commit changes. הקבצים server.mjs, store.mjs, package.json ו־Dockerfile חייבים להיות ברמה העליונה, לצד public ו־server-data. אין להעלות ZIP כקובץ יחיד או תיקייה נוספת שעוטפת את הפרויקט. אין להעלות קובץ .env אמיתי או מפתחות. .env.example מכיל שדות ריקים ודוגמאות בלבד.

## 2. מסד נתונים חינמי

1. פתחי חשבון ב־https://app.turso.tech/ ובחרי Free.
2. צרי מסד בשם playme, מסוג **libSQL**, באזור אירופי קרוב לשרת. הלקוח שבחבילה הוא @libsql/client; אין לבחור במנוע Turso החדש עבור גרסה זו.
3. העתיקי את Database URL ואת Auth Token של המסד עם הרשאות קריאה וכתיבה. אם מוצעת תפוגה לטוקן, בחרי משך מתאים ותכנני חידוש לפני התפוגה.
4. לא צריך ליצור טבלאות ידנית. השרת יוצר אותן בהפעלה הראשונה.
5. שמרי את הטוקן רק בשדה הסודי ב־Render; הוא מאפשר גישה למסד כולו.

למקרה שממשק האתר השתנה, התיעוד הרשמי מסביר גם יצירת libSQL באמצעות CLI: `turso db create playme` ללא הדגל `--tursodb`. אין צורך להתקין CLI אם יצירת libSQL זמינה בממשק.

## 3. הגדרות Render

New Web Service → Git Provider → einav-gal/PlayMe:

| שדה | ערך |
|---|---|
| Name | PlayMe או שם פנוי אחר |
| Language | Docker |
| Branch | main |
| Region | Frankfurt אם זמין |
| Root Directory | ריק |
| Dockerfile Path | ./Dockerfile |
| Instance Type | Free |
| Health Check Path | /health |

אין להוסיף דיסק בתשלום ואין צורך ליצור Render Postgres. מסד ה־Postgres החינמי של Render פג אחרי 30 יום ואינו המסד של החבילה הזו.

ב־Environment Variables יש להוסיף:

| Key | Value |
|---|---|
| AUTH_MODE | access-key |
| ADMIN_EMAIL | כתובת המייל שלך, לזיהוי חשבון המנהלת |
| ADMIN_ACCESS_KEY | מפתח אקראי פרטי שתצרי לפי הסעיף הבא |
| TURSO_DATABASE_URL | כתובת מסד libSQL שהעתקת |
| TURSO_AUTH_TOKEN | הטוקן הסודי שהעתקת |

השאירי APP_ORIGIN לא מוגדר: Render מספק RENDER_EXTERNAL_URL והשרת משתמש בכתובת האמיתית שלו. אין להמציא כתובת לפי שם השירות. אם בעתיד מחברים דומיין מותאם, הגדירי APP_ORIGIN לכתובת המדויקת עם https וללא לוכסן בסוף.

לאחר מילוי השדות לחצי Deploy web service. חכי ל־Live ואז פתחי את הכתובת ש־Render מציג. אל תשלחי צילומי מסך שחושפים ADMIN_ACCESS_KEY או TURSO_AUTH_TOKEN.

## 4. יצירת מפתח ניהול

פתחי במחשב את tools/create-admin-key.html בלחיצה כפולה. לחצי יצירת מפתח חדש, העתיקי אותו, שמרי במנהל סיסמאות והזיני ב־Render תחת ADMIN_ACCESS_KEY. העמוד עובד מקומית, ללא שירות חיצוני וללא שמירה אוטומטית. **אין לשלוח את המפתח לעוזרת או להעלות אותו ל־GitHub.**

בכניסה הראשונה למשחק הזיני את אותו מפתח. יופיע ניהול המשחק. שינוי המפתח ב־Render והפעלה מחדש מבטלים את המפתח וההתחברויות הישנים של המנהלת, בלי למחוק משתמשים או התקדמות. אין סיסמת ברירת מחדל.

## 5. פתיחת גישה לחבר או ללקוח

1. היכנסי לניהול המשחק ופתחי גישה למייל של הלקוח, עם משך מתאים.
2. בעמוד יופיע קוד אקראי אישי **פעם אחת בלבד**. העתיקי ושמרי אותו. שום הודעה לא נשלחת אוטומטית.
3. שלחי ללקוח את כתובת המשחק ואת הקוד. הוא מדביק את הקוד בכניסה.
4. תוקף הגישה מתחיל כשהוא מתחיל משחק ראשון.
5. פתיחת גישה מחדש לאותו מייל מייצרת קוד חדש, מבטלת את הקודם ומנתקת את ההתחברויות הקודמות. ביטול גישה מבטל גם את הקוד.

מסד הנתונים שומר רק גיבוב של הקוד. אי אפשר לראות בו את הקוד המקורי. קוד ניתן להעברה; התחברות חדשה באותו חשבון מנתקת את ההתחברות הקודמת. משתמש יכול גם לצלם קלף שהוא רואה. המערכת מצמצמת שיתוף וגישה לא מורשית, ואינה הבטחה למניעת העתקה מוחלטת.

## מגבלות הפיילוט

- Render Free נרדם אחרי 15 דקות ללא תעבורה, וההתעוררות יכולה להימשך בערך דקה. הנתונים נשארים ב־Turso.
- החינם כפוף למכסות ולתנאי Render ו־Turso, כפי שמוצגים בחשבון. אין הבטחת חינם לצמיתות או זמינות לשימוש מסחרי.
- השרת מיועד לעותק יחיד ולקבוצת ניסוי קטנה. הבקשות מסודרות בתור כדי למנוע התנגשות בשינויי משחק. אין להפעיל כמה עותקים או כמה תהליכי Node מול המסד הזה ללא שינוי ניהול המקביליות.
- יש לבדוק את התאמת תוכן המשחק לתנאי השירותים. חיבור לסליקה בהמשך הוא בדיקה נפרדת.
- אין עדיין גיבוי עצמאי מתוזמן. יש לתכנן גיבוי ואפשרות שחזור לפני הרחבת המכירה, ולא להסתמך רק על תוכנית חינמית.
- אין מעבר אוטומטי של נתוני SQLite מגרסה 1 ל־Turso. במקרה הזה עדיין לא הופעל שרת קודם. אם כבר הוזנו משתמשים או משחקים בגרסה הישנה, יש לייצא ולייבא אותם בנפרד לפני המעבר.
- תזמון נשמר כל עשר שניות; בניתוק יכול להיות פער של עד כעשר שניות.

## בדיקות

נדרש Node.js 24. הריצו `npm install`, אחר כך `npm test` ו־`npm run check`.

עברו 24 בדיקות אוטומטיות: הרשאות, כניסה במייל ובקוד אישי, תפוגה, ביטול והחלפת קוד, ניתוק התחברות קודמת, CSRF, חסימת ניסיונות, כללי המשחק, עדכון בו־זמני ואימות ששמירת ההתקדמות נשארת לאחר הפעלה מחדש של האפליקציה.

בדיקת המתאם של Turso השתמשה בלקוח libSQL מדומה ואסינכרוני עם SQLite אמיתי, כולל rollback ותקלת חיבור. היא **אינה בדיקת חיבור לענן Turso**. הגישה ל־npm חסומה בסביבת העבודה (403), ולכן @libsql/client לא הותקן כאן, ולא נבדקו בניית Docker או חיבור אמיתי לשירות. החבילות יותקנו בבנייה של Render. בוצעו בדיקות תחביר לממשק ובדיקת אתחול המשחק עם DOM מדומה; לא בוצעה בדיקה חזותית בדפדפן או בנייד.

לאחר הפריסה יש לבדוק כניסת מנהלת, יצירת לקוח, כניסת לקוח, התחלת משחק, החלפת תור, הפעלה מחדש של Render ובדיקה שההרשאות והמשחק נשמרו. בצעי גם בדיקת ניתוק אינטרנט וביטול גישה, לפני הפצה או מכירה.

## מצב מייל ואירוח עצמי

אפשר להפעיל AUTH_MODE=email ולהגדיר SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD ו־MAIL_FROM אצל ספק שמתאים למוצר. SMTP רגיל בפורטים 25, 465 ו־587 חסום ב־Render Free; מצב זה לא מוגדר בפיילוט. אין בחבילה מימוש של ספק מייל API.

אפשר עדיין להשתמש ב־Docker Compose + Caddy על שרת עצמאי ובמסד SQLite מקומי. יש להגדיר APP_ORIGIN, SITE_DOMAIN ו־DATABASE_PATH, ולספק דיסק קבוע. על Render בתשלום עם דיסק קבוע בלבד ניתן להגדיר ALLOW_RENDER_LOCAL=1 במקום Turso. אין לעשות זאת ב־Free.

## מקורות ההגדרות

- https://render.com/docs/free
- https://render.com/docs/docker
- https://render.com/docs/environment-variables
- https://turso.tech/pricing
- https://docs.turso.tech/sdk/ts/reference
- https://docs.turso.tech/quickstart

© FRICTION
