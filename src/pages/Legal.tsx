import type { ReactNode } from "react";
import { Logo } from "../components/ui";
import { navigate } from "../router";

interface Section {
  id: string;
  title: string;
  body: ReactNode;
}

const SECTIONS: Section[] = [
  {
    id: "status",
    title: "Not a medical device",
    body: (
      <>
        <p>
          SokeriID is a design tool. It has not been reviewed, cleared or approved by any regulator — it
          carries no CE mark, no UKCA mark, no FDA clearance and no notified-body certificate — and it
          is not a medical device, a clinical decision support system or a treatment of any kind.
        </p>
        <p>
          It draws text you typed on an image and copies that text to a passive tag. Every dose,
          allergy, contact and instruction is your own wording; the app does not check any of it, does
          not calculate insulin, and does not monitor glucose.
        </p>
      </>
    ),
  },
  {
    id: "emergency",
    title: "Emergency use",
    body: (
      <>
        <p>
          A lock screen or a sticker is a prompt for a bystander, never a call for help. It cannot call
          anyone, cannot check you, and stops working if the wallpaper changes, the battery dies, the
          tag is damaged, or the phone is locked in a way that hides the image.
        </p>
        <p>
          In an emergency, call your local emergency number first. Keep any medical ID bracelet or card
          your clinician recommends, and check every detail of your record against your prescription
          and your care team.
        </p>
      </>
    ),
  },
  {
    id: "data",
    title: "What happens to your record",
    body: (
      <>
        <p>
          The record is stored in this browser only, under the localStorage key{" "}
          <code>sokeriid.state.v1</code>. Nothing is uploaded: the app has no server, no account, no
          analytics, no cookies and makes no third-party requests while it runs — fonts, icons and
          wallpapers are served from the same origin, and the offline cache holds the app, not your
          record.
        </p>
        <p>
          Exporting creates a file on your device — a wallpaper PNG, an A4 sheet, a JSON record or a QR
          image. A saved file leaves the app's control; treat it like a printed medical record. The JSON
          copy is the only backup: clearing this site's data in the browser deletes the record from the
          app.
        </p>
      </>
    ),
  },
  {
    id: "privacy",
    title: "Privacy and the law",
    body: (
      <>
        <p>
          Because no personal data is transmitted to any service operated for this project, there is no
          health data held on a server to be accessed, corrected, ported, restricted or erased on
          request, and no data to sell or share. Deleting the record in your browser, or clearing site
          data, is the deletion — and it happens on your device, immediately.
        </p>
        <p>
          That is the whole of the privacy position under the GDPR, the UK GDPR, the CCPA/CPRA and
          comparable laws: no collection, no sale, no sharing, no profiling, no automated decisions, no
          cross-site tracking. If you fork this project and add a host, analytics or a backend, you
          become the operator of that data and this statement no longer covers your deployment.
        </p>
        <p>
          This page is a plain description of how the software behaves, not legal advice, and it cannot
          certify compliance in every jurisdiction. Rules for software that touches health information
          differ by country and by how you deploy it.
        </p>
      </>
    ),
  },
  {
    id: "shared",
    title: "A tag is readable by anyone",
    body: (
      <>
        <p>
          A standard NFC tag is readable by any phone that supports NFC, by design and without a
          password. Anyone who can unlock your phone can read the wallpaper. Write only what a stranger
          should know in an emergency, and never put on a tag what you would not put on a card in your
          wallet.
        </p>
        <p>
          Locking a tag makes it read-only permanently. Verify the record before you lock it.
        </p>
      </>
    ),
  },
  {
    id: "accessibility",
    title: "Accessibility",
    body: (
      <>
        <p>
          The studio measures text contrast against the pixels it actually painted — wallpaper, blur,
          scrim and tint included — and warns below 4.5:1, the WCAG 2.2 AA threshold for body text.
          Every control is a native link, button or form field, so Tab reaches it in reading order and
          Enter or Space activates it. Focus is drawn by one <code>:focus-visible</code> rule — a 2 px
          outline in the accent colour, offset 3 px — instead of being left to the browser default, and
          motion and smooth scrolling are switched off under <code>prefers-reduced-motion</code>.
        </p>
        <p>
          This page and the studio were checked at 320 px wide, the narrowest phone in common use: the
          document does not scroll sideways, and the studio's section navigation scrolls on its own
          rather than widening the page. That is a check of the specific points above, not an audit
          against every WCAG success criterion, and no conformance level is claimed.
        </p>
        <p>
          The exported wallpaper is a picture: it cannot be read by a screen reader and cannot be zoomed
          if the layout is full. The text record written to the tag is plain text, which is the more
          accessible of the two.
        </p>
      </>
    ),
  },
  {
    id: "licences",
    title: "Licences",
    body: (
      <>
        <p>
          The source is published under the MIT licence — use it, change it, self-host it, including
          commercially, with no warranty. The typefaces are under the SIL Open Font License 1.1, and the
          small number of libraries are MIT. The exact versions and notices are in{" "}
          <a href="https://github.com/ErdalBirinci/SokeriID/blob/main/THIRD-PARTY-NOTICES.md">THIRD-PARTY-NOTICES.md</a>{" "}
          and{" "}
          <a href="https://github.com/ErdalBirinci/SokeriID/blob/main/LICENSE">LICENSE</a>.
        </p>
        <p>
          Product names that appear in examples — insulins, pumps, sensors — belong to their owners and
          are used only as sample data you replace with your own.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes",
    body: (
      <>
        <p>
          This page ships with the application and changes with it; its history is the repository's
          history. The software is provided as-is, without warranty of any kind, and the authors are not
          liable for any loss arising from its use — the full text is in the MIT licence.
        </p>
        <p>
          Found something wrong or unsafe? Open an issue at{" "}
          <a href="https://github.com/ErdalBirinci/SokeriID/issues">github.com/ErdalBirinci/SokeriID</a>.
        </p>
      </>
    ),
  },
];

export function Legal() {
  return (
    <div className="legal">
      <header className="legal__bar">
        <a
          className="studio__brand"
          href={import.meta.env.BASE_URL}
          onClick={(event) => {
            event.preventDefault();
            navigate("/");
          }}
          aria-label="SokeriID home"
        >
          <Logo />
        </a>
        <button className="btn btn--ghost btn--sm" type="button" onClick={() => navigate("/")}>
          Back to the site
        </button>
      </header>

      <main className="legal__main">
        <p className="label">Legal &amp; privacy</p>
        <h1 className="legal__title">What SokeriID is, and what it is not.</h1>
        <p className="legal__lead">
          A short, concrete account of the software's status, what it does with your record, and the
          licences it is published under — written to be read, not to be scrolled past.
        </p>
        <p className="legal__meta">Last updated 4 December 2026 · Versioned with the app</p>

        <div className="legal__sections">
          {SECTIONS.map((section) => (
            <section className="legal__section" id={section.id} key={section.id}>
              <h2>{section.title}</h2>
              <div>{section.body}</div>
            </section>
          ))}
        </div>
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
            <a
              href={import.meta.env.BASE_URL}
              onClick={(event) => {
                event.preventDefault();
                navigate("/");
              }}
            >
              Home
            </a>
            <a
              href={import.meta.env.BASE_URL + "studio"}
              onClick={(event) => {
                event.preventDefault();
                navigate("/studio");
              }}
            >
              Studio
            </a>
            <a href="https://github.com/ErdalBirinci/SokeriID">Source</a>
          </nav>
        </div>
        <p className="footer__legal">
          © {new Date().getFullYear()} SokeriID · MIT licensed · Not a medical device · Call your local
          emergency number first.
        </p>
      </footer>
    </div>
  );
}
