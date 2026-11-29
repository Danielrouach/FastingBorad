# Personal Fasting Board

דף סטטי בעברית עם שעון צום, ציר זמן, הנחיות שתייה ומקורות. נתוני המעקב נשמרים בדפדפן באמצעות localStorage.

## הרצה מקומית

מתיקיית הפרויקט מריצים `python -m http.server 8000` ופותחים את [localhost:8000](http://localhost:8000).

## פרסום ב־GitHub Pages

1. העלה את תוכן התיקייה לשורש הענף `main` במאגר GitHub.
2. בהגדרות המאגר, תחת **Pages**, בחר **Deploy from a branch** ואז `main` ו־`/(root)`.
3. הגדר **Custom domain** כ־`fasting.rouach.org`. הקובץ `CNAME` כולל את הכתובת.
4. אצל ספק ה־DNS של `rouach.org`, צור רשומת `CNAME` בשם `fasting` שמצביעה ל־`danielrouach.github.io`. אם המאגר נמצא תחת חשבון אחר, השתמש בכתובת `OWNER.github.io` של בעל המאגר. ב־Cloudflare השתמש ב־**DNS only** בעת ההגדרה. לאחר אימות הדומיין והנפקת התעודה, סמן **Enforce HTTPS** ב־GitHub.
5. פתח את [fasting.rouach.org](https://fasting.rouach.org) ובדוק שהדף נטען ושהשעון שומר מעקב לאחר רענון.

[הגדרת מקור פרסום](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [הגדרת דומיין מותאם](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)
