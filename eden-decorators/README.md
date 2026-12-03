# Eden Decorators website

Static website for Eden Decorators Ltd (commercial and industrial painting contractors, Armagh, est. 1981). It uses a white header with Eden's logo, a rotating photo banner on the home page and a dark, corporate finish in Eden's own colours.

**Palette:** logo blue `#0058a0`, Eden blue `#1c89c4`, sky blue `#39b2e1`, and the logo's three bars: yellow `#fff03b`, teal `#15465d` and orange `#f47a37`.

## Pages
- `index.html`: home page. A full-width banner changes slide every 5 seconds (with pause, previous/next and swipe), followed by services, sectors and a call to action.
- `about.html`: history, team, services, process and areas covered
- `industrial.html`: industrial services and sectors
- `commercial.html`: commercial services, scheduling and clients
- `contact.html`: phone, email, address and an enquiry form

## Banner photos
Put five landscape photos (ideally 1920×1080 or larger, JPG) in `assets/banner/` named:

| File | Slide |
|---|---|
| `slide-1.jpg` | Commercial and industrial painting contractors (a team or a finished job) |
| `slide-2.jpg` | Industrial painting (factory, steelwork, spraying) |
| `slide-3.jpg` | Commercial painting (office, school, hospital or hotel interior) |
| `slide-4.jpg` | New build and spraying |
| `slide-5.jpg` | Coverage across Northern Ireland |

Each photo appears automatically, darkened on the left so the text stays readable. A slide with no photo shows a designed background in the logo colours instead. Eden's own job photos will look most credible. Otherwise, use photos you have the rights to.

## Editing
- **Phone, email and address:** change `EDEN_CONFIG` at the top of `js/main.js`. Every page updates. The email address is a placeholder (`info@edendecorators.co.uk`), so confirm the real inbox, because the enquiry form sends to it.
- **Logo:** `assets/eden-logo.png` is Eden's logo with its background removed. A larger, sharper original would be better if one is available.
- **Slide timing:** `SLIDE_MS` in `js/main.js` (5000 = 5 seconds).
- Styles are in `css/style.css`. Page text is in the HTML files.

## Running it
There's no build step. Open `index.html`, or upload the folder to any static host.
