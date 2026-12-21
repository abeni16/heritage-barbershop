# Heritage Barber Shop: website

A static site with no build step: plain HTML, CSS and JavaScript.

## Preview locally
```bash
python3 -m http.server 5173
```
Then open http://localhost:5173

## Live site
https://abeni16.github.io/heritage-barbershop/

It is hosted on GitHub Pages from the `main` branch of this repository. Every push to `main` updates the live site within a minute or two.

When you change `css/style.css` or a file in `js/`, raise the `?v=` number on its link in `index.html` so visitors' browsers load the new version.

### Next steps
1. Add the website URL to the Google Business Profile.
2. Submit `sitemap.xml` in Google Search Console.
3. To use your own domain later, set it under Settings → Pages on GitHub, then replace the `abeni16.github.io/heritage-barbershop` address in `index.html`, `sitemap.xml` and `robots.txt`.

## Edit content
- Text in all three languages (English, Amharic, Afaan Oromo): `js/i18n.js`
- Booking phone, opening hours and time-slot length: the constants at the top of `js/main.js`
- Photos: `assets/img/`.

## How booking works
The customer picks a service, day and time and enters their name and phone number. The site then opens WhatsApp, or the SMS app, with a ready-made booking message to +251 91 148 2467. No server or database is needed.
