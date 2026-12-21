# Heritage Barber Shop: website

A static site with no build step: plain HTML, CSS and JavaScript.

## Preview locally
```bash
python3 -m http.server 5173
```
Then open http://localhost:5173

## Deploy
Upload the whole folder, **except `originals/`**, to any static host (Netlify, Vercel, GitHub Pages, cPanel).
On Netlify you can drag and drop the folder at app.netlify.com/drop.

After the site is live:
1. Add `<link rel="canonical" href="https://YOUR-DOMAIN/">` in `index.html` (there is a comment marking the spot).
2. Replace `YOUR-DOMAIN` in `sitemap.xml` and `robots.txt`.
3. Add the website URL to the Google Business Profile, and submit the sitemap in Google Search Console.

## Edit content
- Text in all three languages (English, Amharic, Afaan Oromo): `js/i18n.js`
- Booking phone, opening hours and time-slot length: the constants at the top of `js/main.js`
- Photos: `assets/img/`. Originals are kept in `originals/`.

## How booking works
The customer picks a service, day and time and enters their name and phone number. The site then opens WhatsApp, or the SMS app, with a ready-made booking message to +251 91 148 2467. No server or database is needed.
