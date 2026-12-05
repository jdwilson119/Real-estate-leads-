# Omni Tempus website

Static website for Omni Tempus (AI automation agency): black, red and gold, with an interactive 3D landing hub.

## Pages
- `index.html`: 3D hub (drag to rotate, click a node to open a page)
- `about.html`: About us
- `founder.html`: Meet Jonny
- `who-we-help.html`: Who we help, with a hidden-cost calculator
- `contact.html`: Enquiry page (email, phone and a form)

## Editing
- **Email and phone:** change `OMNI_CONFIG` at the top of `js/main.js`. Every page updates.
- **Founder photo:** add `assets/jonny.jpg` and follow the comment in `founder.html`.
- Styles live in `css/style.css`. The 3D scene is in `js/hub.js` (three.js r128, bundled in `js/vendor`).

## Running it
There's no build step. Open `index.html` or upload the folder to any static host (Netlify, Vercel, GitHub Pages, cPanel, etc.).

## Client guide (PDF)
`brochure/Omni-Tempus-Client-Guide.pdf` is an 8-page guide to send clients before sales calls (cover, introduction, The Reason, The Plan, The Action, The Results, Pricing, Before our call).
To change it, edit `brochure/build_guide.py` (text and the CONTACT details at the top) or `brochure/guide.css` (styling), then run `python3 brochure/build_guide.py` (needs Node with Playwright).
