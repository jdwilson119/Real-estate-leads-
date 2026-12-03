# Eden Decorators website

Static website for Eden Decorators Ltd (commercial and industrial painting contractors, Armagh, est. 1981). It follows the Omni Tempus layout (dark theme, interactive 3D landing hub) with a restrained, corporate finish in Eden's own palette from edendecorators.co.uk.

**Palette:** sky blue `#39b2e1`, Eden blue `#1c89c4`, mid blue `#2d75b1`, deep blue `#0058a0`, signature yellow `#fff13a`.

## Pages
- `index.html`: 3D hub. A matte paint roller sits at the centre with fine orbit lines drawn around it, and four paint tins link to the pages (drag to rotate, click a tin to open its page).
- `about.html`: history, team, services, process and areas covered
- `industrial.html`: industrial services and sectors
- `commercial.html`: commercial services, scheduling and clients
- `contact.html`: phone, email, address and an enquiry form

## Editing
- **Phone, email and address:** change `EDEN_CONFIG` at the top of `js/main.js`. Every page updates. The email address is a placeholder (`info@edendecorators.co.uk`), so confirm the real inbox, because the enquiry form sends to it.
- **Logo:** `assets/logo-mark.svg` is a stand-in monogram (white "E" with a yellow middle bar). Replace it with Eden's real logo if you prefer.
- Styles are in `css/style.css`. The 3D scene is in `js/hub.js` (three.js r128, bundled in `js/vendor`).

## Running it
There's no build step. Open `index.html`, or upload the folder to any static host.
