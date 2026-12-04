# SokeriID

**Emergency lock screen and offline NFC medical ID for Type 1 Diabetes.**

[![Pages](https://github.com/ErdalBirinci/SokeriID/actions/workflows/pages.yml/badge.svg)](https://github.com/ErdalBirinci/SokeriID/actions/workflows/pages.yml)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-11151a)](LICENSE)

**Live:** https://erdalbirinci.github.io/SokeriID/ · **Studio:** https://erdalbirinci.github.io/SokeriID/studio · **Legal:** https://erdalbirinci.github.io/SokeriID/legal

SokeriID turns the wallpaper you already love into a legible medical notice — the insulin you take,
the insulin nobody should give you while you are unconscious, and the people who can answer questions
for you — then writes the same record to an ordinary NFC tag that needs no battery, app or network to
be read. Built with React, TypeScript, the HTML5 Canvas API and the Web NFC API. There is no backend.

![The SokeriID landing page: a headline reading "Your lock screen should speak for you", next to a phone showing the emergency lock screen it generates](docs/screenshots/landing.png)

---

## The minute it is for

You are on a pavement, low, and cannot finish a sentence. The person kneeling next to you has your
phone in their hand and no idea what you need. A lock screen cannot call an ambulance, but it can say
**NO INSULIN IF UNCONSCIOUS** in a type size that cannot be misread — and it can give them two phone
numbers to call instead of guessing.

That is the whole product: one image at the exact pixel size of your phone, one passive tag for the
pocket, and no account, no sync and no server anywhere in the path.

---

## What you get out of the studio

Four artefacts, all generated on your own device from the same record.

| Output | Size | Where it goes |
| --- | --- | --- |
| **Lock screen wallpaper** | your phone's exact pixels (e.g. 1179 × 2556) | set as the lock screen |
| **Wallet card** | 1012 × 638 px — 85.6 × 54 mm at 300 dpi | printed, or behind a phone case |
| **Print sheet** | A4 at 300 dpi, eight cards with cut marks | a fridge, a bag, a relative's house |
| **Offline NFC tag** | one NDEF text record, 144–888 bytes | NTAG213 / 215 / 216 sticker |

### The lock screen itself

Drawn by the same canvas you see in the preview, so the export is exactly what you approved — clock
zone clear of text, the rule in the accent colour, insulins and contacts in priority order, and a
measured contrast check before anything is written.

<img src="docs/screenshots/lock-screen.png" alt="A generated lock screen: Maya Ellison, Type 1 Diabetes, a red NO INSULIN IF UNCONSCIOUS rule, basal and bolus insulin, a QR code and three emergency contacts" width="360" />

### The wallet card and the print sheet

The card is credit-card sized, so it survives a wallet and a laminator. The sheet is for the people
who will never write a tag: eight cards, crop marks, and the reminder printed at the bottom.

<p>
  <img src="docs/screenshots/wallet-card.png" alt="A printed wallet card: SokeriID, the person's name, the no-insulin rule, insulin doses and emergency contacts on a light card" width="420" />
  <img src="docs/screenshots/print-sheet.png" alt="An A4 sheet holding eight identical wallet cards in two columns, with crop marks and a footer reading SokeriID offline medical ID, not a medical device" width="300" />
</p>

---

## The studio

Six numbered sections, a live preview that is the export, and every change saved in this browser as
you type.

![The SokeriID studio: identity fields on the left, live phone preview on the right showing the same lock screen](docs/screenshots/studio.png)

1. **Identity** — name, date of birth, blood type, weight. Only what a responder would actually read;
   the "record strength" bar tells you when you have said enough.
2. **Emergency wording** — the headline rule, one instruction, and an optional footer line.
3. **Insulin & devices** — basal, bolus, correction factor, sensor, pump.
4. **Contacts** — up to three, with a role ("partner", "flatmate") so a stranger knows who to call first.
5. **Photo & design** — four templates (Signal, Rail, Split, Clarity), your own photo, accent colour,
   scrim, and a QR toggle.
6. **Export & NFC** — the four exports, the install guide, and the tag writer.

### Export, install and the tag

![The export section of the studio: device size, three export buttons, a Put it on your phone guide for iPhone and Android, and the offline medical ID tag panel with NTAG213/215/216 choices](docs/screenshots/studio-export.png)

- **Download wallpaper** renders at full resolution on your device and saves the PNG.
- **Wallet card** and **Print sheet (A4)** render the same record at print size.
- **Put it on your phone** is the step people skip: it lists the iPhone and Android settings,
  including the depth effect that hides a card behind the clock, and the reminder to also fill in the
  phone's own Medical ID — iOS Health → Medical ID, Android → Settings → Safety & emergency.

The NFC panel is written for the honest case: Web NFC exists only in Chrome and Edge on Android, so a
desktop browser is told plainly that it cannot write, and that the record can be carried over to an
Android phone. On the phone the panel shows the byte meter — the exact payload with framing, against
the tag you own — and the record is filled in priority order until it would overflow:

```
1. NO INSULIN IF UNCONSCIOUS          5. other medications
2. basal / bolus insulin              6. conditions
3. two emergency contacts             7. clinician
4. allergies                          8. everything else, if there is room
```

A 144-byte NTAG213 carries the rule and the insulins; a 888-byte NTAG216 carries almost the whole
record. The app never truncates mid-sentence — it stops before a field that does not fit.

### The QR fallback

Most phones in a stranger's hand are iPhones, and iPhones do not read NFC tags in the background. The
QR code on the card is the second path: a deliberately short text record — the rule, the insulins and
two numbers — so the code stays coarse enough to scan from a lock screen. It is generated offline, in
the same canvas, and can be switched off in *Photo & design*.

---

## On a phone, and with no signal

The build registers a service worker that precaches the shell, the typefaces, the wallpapers and the
hashed JavaScript — discovered from the deployed `index.html`, because the names change every build.
After one visit the studio opens with no connection at all, which matters: the moment this page is
needed is usually the moment there is no signal. `manifest.webmanifest` makes it installable, starting
at the studio.

<img src="docs/screenshots/mobile.png" alt="The studio on a 390 pixel wide phone screen: the live preview first, then template, surface and clock toggles and the download button" width="300" />

Layouts are checked down to 305 px, the narrowest phone width; nothing scrolls sideways.

---

## Privacy, and what this is not

![The legal and privacy page: "What SokeriID is, and what it is not", with sections on medical device status and emergency use](docs/screenshots/legal.png)

**Nothing leaves the device.** The record lives in `localStorage` under `sokeriid.state.v1`. There is
no server, no account, no analytics, no cookie and no third-party request at runtime — the fonts,
icons and wallpapers are served from the same origin. Deleting the site's data deletes the record;
the JSON export is the only backup.

![The same page scrolled: what happens to your record, the privacy position under GDPR, UK GDPR and CCPA, tag readability and accessibility](docs/screenshots/legal-details.png)

The full position is written out in the app at **[/legal](https://erdalbirinci.github.io/SokeriID/legal)**,
and it is deliberately blunt about the limits:

- **It is not a medical device.** No CE mark, no UKCA mark, no FDA clearance, no notified-body review.
  It does not diagnose, treat, monitor or calculate anything; every dose and contact is text you typed.
- **A tag is readable by anyone** with an NFC phone, and locking one is permanent. Write only what a
  stranger should know.
- **A lock screen cannot call for help.** It stops working if the wallpaper changes, the battery dies,
  or the image is hidden. In an emergency, call your local emergency number first.
- **Accessibility is checked, not certified.** The studio measures the contrast of the pixels it
  actually painted and warns below 4.5:1 (WCAG 2.2 AA for body text); every control is a native link,
  button or field, so Tab reaches it and Enter or Space activates it; focus is drawn with a 2 px accent
  outline, and motion is dropped under `prefers-reduced-motion`. The page was checked at 320 px wide,
  where the document does not scroll sideways. This is not an audit against all of WCAG and no
  conformance level is claimed. The exported wallpaper is a picture — the tag's text record is the
  accessible copy.
- **GDPR, UK GDPR, CCPA/CPRA:** no collection, so no sale, sharing, profiling or cross-site tracking.
  If you fork this and add a host or analytics, you become the operator of that data.

None of that is legal advice, and it does not certify compliance in every jurisdiction — rules for
software that touches health information differ by country and by how you deploy it.

---

## Licences

- **Code and artwork:** MIT — see [LICENSE](LICENSE). Use it, change it, self-host it, commercially
  too, with no warranty.
- **Typefaces:** Inter and Instrument Serif, SIL Open Font License 1.1 — the full text and both
  copyright notices ship with the fonts in [`public/fonts/OFL.txt`](public/fonts/OFL.txt).
- **Libraries:** React and qrcode-generator are MIT; the build-only tools are MIT or Apache-2.0.
  Versions and notices: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

Every name, number and prescription in the screenshots is a fictional sample record. Product names
(Tresiba, NovoRapid, Dexcom) belong to their owners and appear only as text a user replaces.

---

## Run it

```bash
npm install
npm run dev          # http://127.0.0.1:5173
npm run build        # type-checks, then writes dist/
npm run preview      # serve the production build
npm run build:pages  # the GitHub Pages build: base /SokeriID/, writes dist-pages/
npm test             # payload fitting, QR size, contrast maths, card content
```

Node 22 is what CI uses. The studio opens with `?template=signal|rail|split|clarity` to preselect a
layout, which the landing page's template cards use.

## Deploy

`.github/workflows/pages.yml` runs on every push to `main`: installs, **runs the tests**, builds with
`--base=/SokeriID/` — which also writes `studio.html`, `legal.html` and `404.html` from the same shell,
so a deep link is a file Pages can serve rather than a 404 that happens to render — and deploys the
artifact. Nothing is pushed to a branch by hand.

---

## How the rendering works

`src/lib/render.ts` draws everything on a single `<canvas>`, so the preview and the export are the
same code path.

- **Unit-based layout.** Every measurement derives from `min(width, height) / 390`, so a 560 px
  preview and a 1179 × 2556 export are identical compositions.
- **Type that reflows.** Each layout is built from measured text items; if the record is long, the
  whole card shrinks in steps until it fits instead of clipping. Long single lines are truncated with
  an ellipsis rather than overflowing the panel.
- **Glass that respects the photo.** Panels composite a blurred, scrimmed copy of the wallpaper
  (0.4×, then upscaled), then a controlled tint. Because the scrim is applied to the backdrop as well,
  a bright photo cannot turn white text into grey soup.
- **Clock-zone protection.** Content is kept out of the top 30 % of the screen, where iOS and Android
  draw the time. The boundary is visible with *Show safety guides*.
- **Four templates.** `signal` (bottom card), `rail` (tall panel below the clock, contacts anchored at
  the base), `split` (accent rule plus card) and `clarity` (no panels — type over a gradient that
  follows the text block).
- **A measured legibility check.** Before any text is drawn, the renderer reads the pixels the panel
  actually painted — photo, blur, scrim and tint included — takes the worst tenth of that area, and
  reports the WCAG contrast ratio for body and label text. It runs on the on-screen preview only.

## Checks

```bash
npm test
```

Twenty-one tests over the pure functions: NFC payload fitting and priority order, QR length and module
count, contrast maths, the card content the templates receive, and the router's translation of
`/SokeriID/…` into app routes. The workflow runs them before
every deploy.

## Screenshots

The images in this README are captured from the running app, not assembled by hand:

```bash
npm run dev                     # in one shell
node scripts/docs-shots.mjs     # in another
```

The script drives an installed Chrome (or Edge) headless over the DevTools protocol and writes the six
UI screenshots at one width — 1200 px, 390 px for the phone — into `docs/screenshots/`. It uses
headless Chrome on purpose: the in-app browser panel paints a badge over the page corner, and every
screenshot taken through it carries that badge into the README. `CHROME_PATH` and `SHOTS_BASE` cover a
browser or dev server that is not where the script expects.

## Project layout

```
src/
  pages/          Landing, Studio, Legal
  components/     canvas wrapper, device frame, form primitives
  lib/
    render.ts     the wallpaper renderer (four templates, contrast measurement)
    card.ts       the wallet card, 85.6 × 54 mm at 300 dpi
    print.ts      the A4 sheet: eight cards, cut marks
    qr.ts         offline QR matrix and pixel-snapped drawing
    nfc.ts        payload building, fitting and the QR text
    storage.ts    localStorage state, JSON export and restore
    download.ts   PNG export and Web Share
  router.ts       two-and-a-bit routes, base-path aware
public/
  fonts/          Inter + Instrument Serif, with OFL.txt
  icons/          app icons
  wallpapers/     two starter wallpapers
  sw.js           service worker: the app opens with no connection
  manifest.webmanifest
docs/screenshots/ the images in this README
scripts/
  pages-shells.mjs  one shell per route, so Pages answers 200 instead of 404
  docs-shots.mjs    the README screenshots, from headless Chrome
```

## Limits worth stating plainly

- **Any other path is still a 404.** `/SokeriID/studio` and `/SokeriID/legal` are real files in the
  build (`studio.html`, `legal.html`) and answer 200, but every other path — a typo, an old link, a
  `/SokeriID/foo` — is served `404.html`: the app shell with a 404 status, which opens the landing
  page. Adding a route means adding one name to `scripts/pages-shells.mjs`.
- **Web NFC is Android Chrome only.** On iOS the studio can design, export and print, but it cannot
  write a tag — the panel says so instead of failing quietly.
- **The lock screen is a picture.** It cannot be read aloud, and it disappears if the wallpaper
  changes.
- **A tag is a piece of plastic.** It can be destroyed, removed or locked with the wrong record on it.
  Verify before you lock.
- **This is not a medical device, and it is not a replacement for your care team.**
