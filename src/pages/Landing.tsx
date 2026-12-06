import { DeviceFrame } from "../components/DeviceFrame";
import { LockCanvas } from "../components/LockCanvas";
import { Icon, Logo } from "../components/ui";
import { ACCENTS, DEFAULT_DESIGN, SAMPLE_PROFILE, TEMPLATES } from "../data/presets";
import { navigate } from "../router";
import type { Design, TemplateId } from "../types";
import { publicAsset } from "../lib/asset";

const HERO_DESIGN: Design = {
  ...DEFAULT_DESIGN,
  template: "signal",
  surface: "ink",
  accent: "coral",
  scrim: 66,
  wallpaperSrc: publicAsset("/wallpapers/dawn.jpg"),
};

const HERO_RATIO = 1179 / 2556;

const TEMPLATE_DESIGNS: Record<TemplateId, Design> = {
  signal: { ...HERO_DESIGN },
  rail: {
    ...DEFAULT_DESIGN,
    template: "rail",
    accent: "azure",
    surface: "ink",
    scrim: 62,
    wallpaperSrc: publicAsset("/wallpapers/dusk.jpg"),
  },
  split: {
    ...DEFAULT_DESIGN,
    template: "split",
    accent: "amber",
    surface: "paper",
    scrim: 58,
    wallpaperSrc: publicAsset("/wallpapers/dawn.jpg"),
  },
  clarity: {
    ...DEFAULT_DESIGN,
    template: "clarity",
    accent: "jade",
    surface: "ink",
    scrim: 74,
    wallpaperSrc: publicAsset("/wallpapers/dusk.jpg"),
  },
};

const FACTS = [
  "Type 1 Diabetes, stated in capitals",
  "No insulin while unconscious",
  "Exports at native resolution",
  "A tag that needs no battery",
];

const FEATURES = [
  {
    icon: "layers" as const,
    title: "Four legible layouts",
    body: "Signal, Rail, Split and Clarity are composed, not pasted. Type reflows and shrinks instead of running off the screen, so a long insulin name never costs you the phone number underneath it.",
  },
  {
    icon: "sparkle" as const,
    title: "Panels that keep their contrast",
    body: "Every panel samples a blurred copy of your own photograph, then lays a controlled tint over it. Bright beach, dark bar, patterned wallpaper — the type keeps its footing.",
  },
  {
    icon: "clock" as const,
    title: "Clock-zone protection",
    body: "Phones draw the time across the top third of the screen. SokeriID keeps your content out of that zone and shows you the boundary while you compose.",
  },
  {
    icon: "image" as const,
    title: "Pixel-exact exports",
    body: "1179 × 2556, 1320 × 2868, 1080 × 2400, or any size you type. A full-resolution PNG, so the lock screen's own scaling stays sharp.",
  },
  {
    icon: "nfc" as const,
    title: "A record on a passive tag",
    body: "Write a plain NDEF text record to an NTAG213, 215 or 216. Any NFC phone can display it — no app to install, no account, no network at the moment it is read.",
  },
  {
    icon: "lock" as const,
    title: "Nothing leaves the browser",
    body: "No account and no upload. Your record lives in this browser's local storage and is drawn on a canvas in front of you. Airplane mode changes nothing.",
  },
];

const STEPS = [
  {
    n: "01",
    title: "Choose the photograph",
    body: "Upload the wallpaper you already use, or start with one of ours. Pan, zoom, blur and darken it until the type sits on the calm part of the picture.",
  },
  {
    n: "02",
    title: "Write the record once",
    body: "Name, blood type, basal and bolus insulin, pump or sensor, allergies, and up to three people to call in the order you want them called. The rule that matters most is already written for you.",
  },
  {
    n: "03",
    title: "Export it, tag it",
    body: "Download at your phone's exact resolution and set it as wallpaper. Write the same record to an NTAG sticker and drop it behind your bank card. Print the wallet card for the bag.",
  },
];

const SPECS = [
  "NTAG213, 215 or 216 — 144, 504 or 888 bytes of user memory",
  "A plain text NDEF record in English, UTF-8, readable by any NFC phone",
  "Filled in priority order, trimmed to the tag you own",
  "A QR of the essentials, for phones that cannot read a tag",
  "Byte budget shown before writing; verify by reading the tag back",
];

const FAQ = [
  {
    q: "Does this replace a medical ID bracelet?",
    a: "No — it sits beside one. A bracelet survives a dead phone; a lock screen survives a missing bracelet. SokeriID is a second, louder copy of the same facts, and the tag adds a third that needs no unlocking at all.",
  },
  {
    q: "Which phones can write the NFC tag?",
    a: "Chrome or Edge on Android, over a secure origin. Web NFC is not implemented in Safari or Firefox, so an iPhone can read a tag but cannot write one from a web page. The studio states that plainly instead of failing silently — and offers the printable wallet card as the fallback.",
  },
  {
    q: "What exactly goes onto the tag?",
    a: "One plain text record that any NFC phone can display. SokeriID fills it in priority order — the no-insulin rule, the insulins and two contacts first — and stops before the tag overflows, so a 504-byte sticker carries the essentials and an 888-byte one carries almost the whole record. The byte meter shows the exact figure, framing included, before you write.",
  },
  {
    q: "Can someone read the tag without my knowledge?",
    a: "Yes. Passive tags answer any reader in range — that is the point: a paramedic should not need your permission. Treat the tag exactly like a bracelet, and put on it only what you would wear on your wrist.",
  },
  {
    q: "What happens when my insulin changes?",
    a: "Edit the record, export a new wallpaper, rewrite the tag. Most tags can be overwritten indefinitely. If you have permanently locked one, use a fresh sticker — a pack of ten costs less than a coffee.",
  },
  {
    q: "Is my medical data uploaded anywhere?",
    a: "No. There is no backend to upload to. The record is stored in your browser's local storage and cleared with one button — which also means there is nothing to recover if the device is lost, so keep the exported image and the tag.",
  },
];

function openStudio(template?: TemplateId) {
  navigate(template ? `/studio?template=${template}` : "/studio");
}

export function Landing() {
  return (
    <div className="site">
      <header className="nav">
        <div className="nav__inner">
          <a
            className="nav__brand"
            href={import.meta.env.BASE_URL}
            onClick={(event) => {
              event.preventDefault();
              navigate("/");
            }}
          >
            <Logo />
          </a>
          <nav className="nav__links" aria-label="Sections">
            <a href="#why">Why it matters</a>
            <a href="#templates">Templates</a>
            <a href="#nfc">The tag</a>
            <a href="#privacy">Privacy</a>
            <a href="#faq">FAQ</a>
            <a href="https://erdalbirinci.github.io/SokeriLabs/">Sokeri Labs</a>
          </nav>
          <div className="nav__actions">
            <span className="nav__note">No account needed</span>
            <button className="btn btn--primary btn--sm" type="button" onClick={() => openStudio()}>
              Open the studio
              <Icon name="arrow" size={16} />
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero__copy">
            <p className="eyebrow">Type 1 Diabetes · Emergency lock screen</p>
            <h1 className="hero__title">
              Your lock screen should <em>speak for you</em>.
            </h1>
            <p className="hero__lead">
              SokeriID turns the wallpaper you already love into a legible medical notice: the insulin
              you take, the insulin nobody should give you while you are unconscious, and the people
              who can answer questions for you. Then it writes the same record to an ordinary NFC tag —
              no app, no battery, no signal.
            </p>
            <div className="hero__actions">
              <button className="btn btn--primary" type="button" onClick={() => openStudio()}>
                Design my lock screen
                <Icon name="arrow" size={18} />
              </button>
              <a className="btn btn--ghost" href="#how">
                See how it works
              </a>
            </div>
            <div className="hero__trust">
              <span>
                <Icon name="check" size={15} /> Free, no sign-up
              </span>
              <span>
                <Icon name="shield" size={15} /> Nothing uploaded
              </span>
              <span>
                <Icon name="nfc" size={15} /> Works offline
              </span>
            </div>
          </div>

          <div className="hero__figure">
            <span className="hero__halo" aria-hidden="true" />
            <DeviceFrame width={306} ratio={HERO_RATIO} chrome>
              <LockCanvas
                profile={SAMPLE_PROFILE}
                design={HERO_DESIGN}
                width={620}
                height={Math.round(620 / HERO_RATIO)}
              />
            </DeviceFrame>
            <p className="hero__caption">
              <span className="pulse" aria-hidden="true" />
              Drawn live by the studio · 1179 × 2556 · Signal
            </p>
          </div>
        </section>

        <div className="factbar">
          <div className="factbar__inner">
            {FACTS.map((fact) => (
              <span key={fact}>{fact}</span>
            ))}
          </div>
        </div>

        <section className="section gap" id="why">
          <div className="gap__intro">
            <p className="label">01 — The gap</p>
            <h2 className="section__title">
              In a severe low, the explanation is the first thing to go.
            </h2>
            <p className="section__lead">
              Hypoglycaemia can take speech before it takes consciousness. By the time someone finds
              you, the most important fact in the room — that you have Type 1 Diabetes, and that more
              insulin would be dangerous — is locked inside a phone nobody can open.
            </p>
            <p className="pullquote">
              “A wallpaper is the one screen that needs no unlocking, no network, and no permission.”
            </p>
          </div>

          <div className="gap__cards">
            <div className="compare">
              <h3>What a stranger sees</h3>
              <ul>
                <li>A locked phone and a photograph.</li>
                <li>Maybe a bracelet. Maybe nothing at all.</li>
                <li>No way to tell sugar from insulin.</li>
                <li>Nobody to call who knows your name.</li>
              </ul>
            </div>
            <div className="compare compare--accent">
              <h3>What they need instead</h3>
              <ul>
                <li>This is Type 1 Diabetes, not a faint or a seizure.</li>
                <li>No insulin while I am unconscious or low.</li>
                <li>If I can swallow: fast sugar, then emergency services.</li>
                <li>Two numbers that will be answered.</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="section" id="how">
          <div className="section__head">
            <p className="label">02 — How it works</p>
            <h2 className="section__title">Two minutes of typing. Then never again.</h2>
          </div>
          <div className="steps">
            {STEPS.map((step) => (
              <article className="step" key={step.n}>
                <span className="step__n">{step.n}</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section" id="features">
          <div className="section__head">
            <p className="label">03 — The studio</p>
            <h2 className="section__title">
              Built for the worst minute of the day, not the best screenshot.
            </h2>
            <p className="section__lead">
              Every control exists because a real lock screen is read at arm's length, in poor light,
              by someone who has never met you.
            </p>
          </div>
          <div className="features">
            {FEATURES.map((feature) => (
              <article className="feature" key={feature.title}>
                <span className="feature__icon">
                  <Icon name={feature.icon} size={20} />
                </span>
                <h3>{feature.title}</h3>
                <p>{feature.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section" id="templates">
          <div className="section__head">
            <p className="label">04 — Templates</p>
            <h2 className="section__title">Four ways to say it.</h2>
            <p className="section__lead">
              The same record, four different compositions. Pick one, then change the accent, the
              glass and the photo until it belongs to you.
            </p>
          </div>
          <div className="templates">
            {TEMPLATES.map((template) => (
              <button
                className="template"
                key={template.id}
                type="button"
                onClick={() => openStudio(template.id)}
              >
                <span className="template__frame">
                  <DeviceFrame width={188} ratio={HERO_RATIO}>
                    <LockCanvas
                      profile={SAMPLE_PROFILE}
                      design={TEMPLATE_DESIGNS[template.id]}
                      width={420}
                      height={Math.round(420 / HERO_RATIO)}
                    />
                  </DeviceFrame>
                </span>
                <span className="template__meta">
                  <span className="template__name">
                    {template.name}
                    <Icon name="arrow" size={15} />
                  </span>
                  <span className="template__tagline">{template.tagline}</span>
                  <span className="template__desc">{template.description}</span>
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="section nfc" id="nfc">
          <div className="nfc__copy">
            <p className="label">05 — The tag</p>
            <h2 className="section__title">The card in your wallet doesn't need a battery.</h2>
            <p className="section__lead">
              A standard NTAG sticker holds about half a kilobyte. SokeriID writes a plain text record
              — the format every NFC phone can display — filling it in priority order and stopping
              before it overflows. The tag is passive: it wakes up in the reader's field, answers
              once, and goes quiet again.
            </p>
            <ul className="specs">
              {SPECS.map((spec) => (
                <li key={spec}>
                  <Icon name="check" size={16} /> {spec}
                </li>
              ))}
            </ul>
            <p className="nfc__honesty">
              Writing needs Android. iPhones read tags natively but do not expose Web NFC to web
              pages, so the studio writes from Chrome on Android — and prints a wallet card for
              everyone else.
            </p>
          </div>

          <div className="nfc__figure">
            <div className="tagcard">
              <div className="tagcard__top">
                <span className="tagcard__chip">
                  <Icon name="nfc" size={16} /> Passive NDEF
                </span>
                <span className="tagcard__type">NTAG215</span>
              </div>
              <div className="tagcard__body">
                <span className="tagcard__rings" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
                <div>
                  <p className="tagcard__name">Maya Ellison</p>
                  <p className="tagcard__line">Type 1 Diabetes · A+ · 61 kg</p>
                  <p className="tagcard__line tagcard__line--alert">
                    No insulin if unconscious
                  </p>
                </div>
              </div>
              <div className="meter" role="presentation">
                <span className="meter__fill" style={{ width: "62%" }} />
              </div>
              <div className="tagcard__foot">
                <span>Example record · 312 bytes</span>
                <span>504 available</span>
              </div>
            </div>
            <p className="nfc__caption">
              Readable by any phone with NFC · no internet, no app, no pairing
            </p>
          </div>
        </section>

        <section className="privacy" id="privacy">
          <div className="privacy__inner">
            <div>
              <p className="label label--light">06 — Privacy</p>
              <h2>Your medical record never leaves this device.</h2>
              <p className="privacy__lead">
                A medical page that phones home is a medical page you cannot trust. SokeriID has no
                account, no sync and no server that could be breached or subpoenaed.
              </p>
            </div>
            <ul className="privacy__list">
              <li>
                <Icon name="check" size={17} /> Nothing you type is transmitted. Ever.
              </li>
              <li>
                <Icon name="check" size={17} /> Rendering happens on your own canvas, offline.
              </li>
              <li>
                <Icon name="check" size={17} /> One button clears the record from this browser.
              </li>
              <li>
                <Icon name="check" size={17} /> The tag is written directly by your phone's reader.
              </li>
            </ul>
          </div>
        </section>

        <div className="disclaimer">
          <div className="disclaimer__inner">
            <Icon name="shield" size={22} />
            <p>
              <strong>SokeriID is a design tool, not a medical device.</strong> It does not monitor
              glucose, contact anyone, or replace emergency services. Check every detail against your
              own prescription, keep a medical ID bracelet if your clinician recommends one, and in an
              emergency call your local emergency number first.
            </p>
          </div>
        </div>

        <section className="section faq" id="faq">
          <div className="section__head">
            <p className="label">07 — Questions</p>
            <h2 className="section__title">The things people ask first.</h2>
          </div>
          {FAQ.map((item) => (
            <details className="faq__item" key={item.q}>
              <summary>
                {item.q}
                <Icon name="chevron" size={18} />
              </summary>
              <p className="faq__answer">{item.a}</p>
            </details>
          ))}
        </section>

        <section className="cta">
          <div className="cta__card">
            <span className="cta__glow" aria-hidden="true" />
            <h2>
              Give a stranger the sentence <em>you cannot say</em>.
            </h2>
            <p>
              Two minutes now, on your own phone, with nothing uploaded and no account to create. The
              wallpapers are yours to keep; the tag is yours to write.
            </p>
            <button className="btn btn--primary btn--lg" type="button" onClick={() => openStudio()}>
              Design my lock screen
              <Icon name="arrow" size={18} />
            </button>
            <span className="cta__meta">
              Free · No sign-up · {Object.keys(ACCENTS).length} accent colours, if that is what it takes
            </span>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="footer__inner">
          <div>
            <Logo />
            <p className="footer__note">
              A lock screen and a passive tag, for the minute you cannot explain yourself.
            </p>
          </div>
          <nav className="footer__links" aria-label="Footer">
            <a href="#why">Why it matters</a>
            <a href="#nfc">NFC</a>
            <a href="#privacy">Privacy</a>
            <a href="#faq">FAQ</a>
            <a
              href={import.meta.env.BASE_URL + "legal"}
              onClick={(event) => {
                event.preventDefault();
                navigate("/legal");
              }}
            >
              Legal &amp; privacy
            </a>
            <button
              type="button"
              className="linkbtn"
              onClick={() => openStudio()}
            >
              Open the studio
            </button>
          </nav>
        </div>
        <p className="footer__legal">
          © {new Date().getFullYear()} SokeriID. Built with the HTML5 Canvas API and the Web NFC API.
          Not affiliated with any device manufacturer. Not a medical device. All names and numbers on
          this page belong to a fictional record.
        </p>
      </footer>
    </div>
  );
}
