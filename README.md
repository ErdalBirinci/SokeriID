# SokeriID

**Emergency lock screen and offline NFC medical ID for Type 1 Diabetes.**

SokeriID turns a wallpaper into a legible emergency notice — the insulin you take, the insulin
nobody should give you while you are unconscious, and the people who can answer questions for you —
and writes the same record to an ordinary NFC tag that needs no battery, app or network to be read.

Built with React, TypeScript, the HTML5 Canvas API and the Web NFC API. There is no backend.

**Live:** https://erdalbirinci.github.io/SokeriID/ (the studio is at `/studio`)

---

## Run it

```bash
npm install
npm run dev      # http://127.0.0.1:5173
npm run build    # type-checks, then writes dist/
npm run preview  # serve the production build
npm run build:pages  # the GitHub Pages build: base /SokeriID/, writes dist-pages/
npm test         # payload fitting, QR size, contrast maths, card content
```

Node 20+ is recommended (built and tested on Node 24).

---

## What is in the box

| Route     | What it is                                                                 |
| --------- | -------------------------------------------------------------------------- |
| `/`       | The landing page: the argument, the four templates, the tag, the FAQ.       |
| `/studio` | The generator: record, wording, insulin, contacts, photo, export and NFC.   |

The studio opens with `?template=signal|rail|split|clarity` to preselect a layout, which the
landing page's template cards use.

---

## How the rendering works

`src/lib/render.ts` draws everything on a single `<canvas>`, so the preview and the export are the
same code path.

- **Unit-based layout.** Every measurement derives from `min(width, height) / 390`, so a 560 px
  preview and a 1179 × 2556 export are identical compositions.
- **Type that reflows.** Each layout is built from measured text items; if the record is long, the
  whole card shrinks in steps until it fits instead of clipping. Long single lines are truncated
  with an ellipsis rather than overflowing the panel.
- **Glass that respects the photo.** Panels composite a blurred, scrimmed copy of the wallpaper
  (0.4×, then upscaled), then a controlled tint. Because the scrim is applied to the backdrop as
  well, a bright photo cannot turn white text into grey soup.
- **Clock-zone protection.** Content is kept out of the top 30 % of the screen, where iOS and
  Android draw the time. The boundary is visible with *Show safety guides*.
- **Four templates.** `signal` (bottom card), `rail` (tall panel below the clock, contacts anchored
  at the base), `split` (accent rule bar plus card) and `clarity` (no panels — type over a gradient
  that follows the text block).
- **A measured legibility check.** Before any text is drawn, the renderer reads the pixels the panel
  actually painted — photo, blur, scrim and tint included — takes the worst tenth of that area, and
  reports the WCAG contrast ratio for body and label text. The studio warns below 4.5:1, so a bright
  wallpaper cannot quietly turn the record grey. It only runs on the on-screen preview.

`src/lib/card.ts` renders the fallback wallet card at 1012 × 638, which is credit-card size at
300 dpi, so its type sizes are roughly four times their point size.

## How the tag works

`src/lib/nfc.ts` writes **one plain text NDEF record** (`text/plain`, English, UTF-8) — the record
type every NFC phone can display. The text is assembled in priority order:

1. header, name, blood type / weight / date of birth
2. the no-insulin rule and what a helper should do
3. basal and bolus insulin
4. the first two emergency contacts
5. everything else — allergies, clinician, CGM, pump, other medication, conditions, third contact,
   note — added only while the selected tag still has room

The byte meter shows the exact NDEF size (TLV, record header, type length, language code and
UTF-8 payload included), so the number is the number the tag will hold. Tag capacities used:
NTAG213 = 144 B, NTAG215 = 504 B, NTAG216 = 888 B.

**Browser support.** Web NFC exists in Chrome and Edge on Android, on a secure origin. Safari,
Firefox and every desktop browser do not implement it; an iPhone can read an NFC tag natively but
cannot write one from a web page. The studio detects this up front and says so, instead of failing
at the moment of writing.

**Locking a tag is permanent.** Lock it only after verifying it; a locked tag can never be rewritten.

---

## A QR that needs no tag

The card can carry a QR of the essentials — the rule, the insulins and two phone numbers — for the
phones that cannot read a tag (an iPhone in a stranger's hand, typically). It is deliberately short:
every extra line makes the code denser, and a code that needs a second look is not an emergency tool.
Nothing is fetched to draw it (`src/lib/qr.ts`), so it works with no network.

## Printing

*Wallet card* exports 1012 × 638 px — credit-card size at 300 dpi. *Print sheet* exports A4 at
300 dpi with eight cards and cut marks (`src/lib/print.ts`), for the people who will never write a
tag: the card goes in a wallet, on a fridge, or behind a phone case.

## Carrying the record to another device

**Save copy** writes a `.json` file; **Restore** reads it back on the phone that will write the tag.
The NFC panel tells desktop users to continue on Android — this is the mechanism. It is also the only
backup: `localStorage` disappears when browser data is cleared.

## Offline and installable

The build registers a service worker (`public/sw.js`) that precaches the shell, fonts and wallpapers,
then serves cache-first for assets and network-first for navigations. After one visit the studio opens
with no connection — which matters, because the moment this page is needed is usually the moment there
is no signal. `public/manifest.webmanifest` makes it installable to a home screen, starting at
`/studio`. The worker is skipped in development so hot reload keeps working.

## Privacy

No account, no analytics, no network requests carrying your record. Everything you type is held in
`localStorage` under `sokeriid.state.v1`; imports are downscaled to 1800 px and stored as a data URL.
*Clear* removes the record from the browser. Nothing is recoverable from a server, because there is
no server.

---

## Project layout

```
index.html
public/
  fonts/            Inter + Instrument Serif (self-hosted, no external requests)
  wallpapers/       two starter wallpapers
  icons/            app icons, generated from the same mark as the favicon
  sw.js             service worker: the app opens with no connection
  manifest.webmanifest
src/
  components/       DeviceFrame, LockCanvas, form primitives and icons
  data/presets.ts   templates, accents, device sizes, tag sizes, sample record
  lib/
    render.ts       the canvas lock-screen renderer (four templates)
    card.ts         the 300 dpi wallet card renderer
    nfc.ts          payload assembly, byte accounting, Web NFC write/read
    storage.ts      localStorage persistence and wallpaper import
    download.ts     PNG export and Web Share
    qr.ts           offline QR matrix and pixel-snapped drawing
    print.ts        the A4 sheet: eight wallet cards, cut marks, 300 dpi
    nfc.test.ts     payload fitting, priority order, QR length
    render.test.ts  contrast maths and card content
  pages/            Landing.tsx, Studio.tsx
  styles/           tokens + landing + studio styles
```

---

## Limits worth stating plainly

SokeriID is a design and writing tool, not a medical device. It does not monitor glucose, call
anyone, verify a dose or replace emergency services. A wallpaper is a static image: when a dose
changes, export a new one and rewrite the tag. In an emergency, call your local emergency number.

All names, doses and phone numbers in the sample record are fictional.
