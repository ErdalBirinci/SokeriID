import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { DeviceFrame } from "../components/DeviceFrame";
import { LockCanvas } from "../components/LockCanvas";
import type { ContrastReport } from "../lib/render";
import {
  Icon,
  Logo,
  Notice,
  Segmented,
  SelectField,
  SliderRow,
  TextArea,
  TextField,
  Toggle,
} from "../components/ui";
import {
  ACCENT_IDS,
  ACCENTS,
  BLOOD_TYPES,
  DEVICES,
  SAMPLE_PROFILE,
  SURFACES,
  TAGS,
  TEMPLATES,
  WALLPAPERS,
  deviceById,
  outputSize,
} from "../data/presets";
import { renderMedicalCard } from "../lib/card";
import { exportReadiness, recordWarnings } from "../lib/checks";
import { canShareFiles, downloadBlob, downloadCanvas, shareCanvas } from "../lib/download";
import { renderPrintSheet } from "../lib/print";
import { formatBytes, formatReviewDate, slug, uid } from "../lib/format";
import { reviewAgeLabel, reviewState } from "../lib/freshness";
import { useWallpaper } from "../lib/hooks";
import {
  checkNfcSupport,
  measurePayload,
  planNfcPayload,
  readMedicalTag,
  writeMedicalTag,
} from "../lib/nfc";
import { renderLockScreen } from "../lib/render";
import {
  clearState,
  importWallpaper,
  initialState,
  loadState,
  parseState,
  saveState,
  serializeState,
} from "../lib/storage";
import { navigate } from "../router";
import type {
  AccentId,
  AppState,
  Contact,
  Design,
  Profile,
  SavedRecord,
  TemplateId,
} from "../types";

const SECTIONS = [
  { id: "identity", n: "01", label: "Identity" },
  { id: "emergency", n: "02", label: "Emergency wording" },
  { id: "insulin", n: "03", label: "Insulin & devices" },
  { id: "contacts", n: "04", label: "Contacts" },
  { id: "design", n: "05", label: "Photo & design" },
  { id: "export", n: "06", label: "Export & NFC" },
];

const PREVIEW_W = 560;

export function Studio() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [saveNote, setSaveNote] = useState<"idle" | "saved" | "full" | "error">("idle");
  const [toast, setToast] = useState<string | null>(null);
  const [showClock, setShowClock] = useState(true);
  const [busy, setBusy] = useState<null | "png" | "card" | "share" | "print">(null);
  const [dragging, setDragging] = useState(false);
  const [contrast, setContrast] = useState<ContrastReport | null>(null);
  const [scrubbing, setScrubbing] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(
    () => typeof window === "undefined" || window.matchMedia("(min-width: 1181px)").matches,
  );
  const scrubTimer = useRef<number | null>(null);
  const restoreRef = useRef<HTMLInputElement | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<number | null>(null);

  const { profile, design, nfc, records, drill } = state;
  const review = reviewState(profile.reviewedAt);
  const warnings = recordWarnings(profile);
  const image = useWallpaper(design.wallpaperSrc);
  const out = outputSize(design);
  const preset = deviceById(design.device);

  /* ---------- persistence ---------- */

  useEffect(() => {
    const timer = window.setTimeout(() => setSaveNote(saveState(state)), 600);
    return () => window.clearTimeout(timer);
  }, [state]);

  /* ---------- template deep link ---------- */

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("template");
    if (requested && TEMPLATES.some((t) => t.id === requested)) {
      setState((s) => ({ ...s, design: { ...s.design, template: requested as TemplateId } }));
    }
  }, []);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3600);
  };

  const todayValue = () => {
    const now = new Date();
    const pad = (value: number) => String(value).padStart(2, "0");
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  };

  /**
   * A name and one reachable person are the minimum for a record a stranger
   * can act on. A blocked export explains the gap and moves the cursor there.
   */
  const guardExport = () => {
    const readiness = exportReadiness(profile);
    if (readiness.ready) return true;
    const nameMissing = readiness.missing.includes("name");
    showToast(
      nameMissing
        ? "Add your name before exporting — a record with no name cannot identify you."
        : "Add one emergency contact phone before exporting — a stranger needs someone to call.",
    );
    if (nameMissing) {
      document.getElementById("identity")?.scrollIntoView({ block: "start" });
      window.setTimeout(() => document.getElementById("full-name")?.focus(), 320);
      return false;
    }
    if (profile.contacts.length === 0) addContact();
    document.getElementById("contacts")?.scrollIntoView({ block: "start" });
    window.setTimeout(() => document.getElementById("contact-phone-0")?.focus(), 380);
    return false;
  };

  const setProfile = (patch: Partial<Profile>) =>
    setState((s) => ({ ...s, profile: { ...s.profile, ...patch } }));
  const setDesign = (patch: Partial<Design>) =>
    setState((s) => ({ ...s, design: { ...s.design, ...patch } }));
  const setNfc = (patch: Partial<AppState["nfc"]>) =>
    setState((s) => ({ ...s, nfc: { ...s.nfc, ...patch } }));

  /* ---------- contacts ---------- */

  const addContact = () => {
    if (profile.contacts.length >= 3) return;
    setProfile({
      contacts: [...profile.contacts, { id: uid(), name: "", relation: "", phone: "" }],
    });
  };

  const updateContact = (id: string, patch: Partial<Contact>) =>
    setState((s) => ({
      ...s,
      profile: {
        ...s.profile,
        contacts: s.profile.contacts.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      },
    }));

  const removeContact = (id: string) =>
    setState((s) => ({
      ...s,
      profile: { ...s.profile, contacts: s.profile.contacts.filter((c) => c.id !== id) },
    }));

  const moveContact = (index: number, delta: number) =>
    setState((s) => {
      const contacts = [...s.profile.contacts];
      const target = index + delta;
      if (target < 0 || target >= contacts.length) return s;
      const [moved] = contacts.splice(index, 1);
      contacts.splice(target, 0, moved);
      return { ...s, profile: { ...s.profile, contacts } };
    });

  /* ---------- wallpaper ---------- */

  const handleFile = async (file?: File | null) => {
    if (!file) return;
    try {
      const src = await importWallpaper(file);
      setDesign({ wallpaperSrc: src, wallpaperX: 0, wallpaperY: 0, wallpaperZoom: 1 });
      showToast("Photo imported. Everything stays on this device.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not import that image.");
    }
  };

  /* ---------- export ---------- */

  const filename = `sokeriid-${slug(profile.fullName)}-${out.width}x${out.height}.png`;

  const exportCanvas = () => {
    const canvas = document.createElement("canvas");
    renderLockScreen(canvas, profile, design, {
      width: out.width,
      height: out.height,
      image,
    });
    return canvas;
  };

  const handleDownload = async () => {
    if (!guardExport()) return;
    setBusy("png");
    try {
      await downloadCanvas(exportCanvas(), filename);
      showToast(`Exported ${out.width} × ${out.height} PNG.`);
    } catch {
      showToast("The canvas could not be exported in this browser.");
    } finally {
      setBusy(null);
    }
  };

  const handleShare = async () => {
    if (!guardExport()) return;
    setBusy("share");
    try {
      const canvas = exportCanvas();
      const shared = await shareCanvas(canvas, filename, "SokeriID lock screen");
      if (!shared) {
        await downloadCanvas(canvas, filename);
        showToast("Sharing is unavailable here — the PNG was downloaded instead.");
      }
    } finally {
      setBusy(null);
    }
  };

  const handleCard = async () => {
    if (!guardExport()) return;
    setBusy("card");
    try {
      const canvas = document.createElement("canvas");
      renderMedicalCard(canvas, profile, design);
      await downloadCanvas(canvas, `sokeriid-card-${slug(profile.fullName)}.png`);
      showToast("Wallet card exported at 1012 × 638 (credit-card size at 300 dpi).");
    } finally {
      setBusy(null);
    }
  };

  const handlePrint = async () => {
    if (!guardExport()) return;
    setBusy("print");
    try {
      const canvas = document.createElement("canvas");
      renderPrintSheet(canvas, profile, design);
      await downloadCanvas(canvas, `sokeriid-print-${slug(profile.fullName)}.png`);
      showToast("Print sheet exported: A4 at 300 dpi, eight cards at exact size.");
    } finally {
      setBusy(null);
    }
  };

  const handleSaveCopy = () => {
    const blob = new Blob([serializeState(state)], { type: "application/json" });
    downloadBlob(blob, `sokeriid-record-${slug(profile.fullName)}.json`);
    showToast("Record saved as a file — restore it on the phone that will write the tag.");
  };

  const handleRestore = async (file?: File) => {
    if (!file) return;
    try {
      setState(parseState(await file.text()));
      showToast("Record restored from that file.");
    } catch {
      showToast("That file could not be read as a SokeriID record.");
    }
  };

  /* ---------- other people, and the stranger test ---------- */

  const keepRecord = () => {
    const label = profile.fullName.trim() || "Untitled record";
    setState((s) => ({
      ...s,
      records: [...s.records.slice(-7), { id: uid(), label, profile: { ...s.profile } }],
    }));
    showToast("Record kept in this browser. Switch to it from Other people.");
  };

  const switchRecord = (id: string) => {
    setState((s) => {
      const record = s.records.find((r) => r.id === id);
      if (!record) return s;
      const current: SavedRecord = {
        id: uid(),
        label: s.profile.fullName.trim() || "Untitled record",
        profile: s.profile,
      };
      return {
        ...s,
        profile: record.profile,
        records: [...s.records.filter((r) => r.id !== id), current],
      };
    });
    showToast("Switched record. The one you were editing is kept in the list.");
  };

  const removeRecord = (id: string) => {
    setState((s) => ({ ...s, records: s.records.filter((r) => r.id !== id) }));
  };

  const setDrill = (result: "pass" | "needs-work") =>
    setState((s) => ({
      ...s,
      drill: { at: new Date().toISOString().slice(0, 10), result },
    }));

  /* ---------- NFC ---------- */

  const support = useMemo(() => checkNfcSupport(), []);
  const plan = useMemo(() => planNfcPayload(profile, nfc), [profile, nfc]);
  const payload = useMemo(() => ({ text: plan.text }), [plan.text]);
  const metrics = useMemo(() => measurePayload(payload, nfc), [payload, nfc]);
  const [nfcBusy, setNfcBusy] = useState<null | "write" | "read">(null);
  const [nfcStatus, setNfcStatus] = useState("");
  const [nfcError, setNfcError] = useState<string | null>(null);
  const [verified, setVerified] = useState<string | null>(null);
  const [writeConfirmed, setWriteConfirmed] = useState(false);

  const fits = metrics.total <= metrics.capacity;
  // A tag is written once and then lives in a wallet; the summary above is the
  // only chance to notice what it will not say.
  const canWrite = support.supported && fits && writeConfirmed;

  const handleWrite = async () => {
    setNfcBusy("write");
    setNfcError(null);
    setVerified(null);
    try {
      await writeMedicalTag(payload, setNfcStatus);
      setWriteConfirmed(false);
      showToast("Tag written. Verify it before the tag goes in your wallet.");
    } catch (err) {
      setNfcError(
        err instanceof Error
          ? err.message
          : "The write failed. Keep the tag still against the phone and try again.",
      );
    } finally {
      setNfcBusy(null);
      setNfcStatus("");
    }
  };

  const handleVerify = async () => {
    setNfcBusy("read");
    setNfcError(null);
    setVerified(null);
    try {
      const read = await readMedicalTag(25000, setNfcStatus);
      const matches = read.text.trim() === payload.text.trim();
      setVerified(
        matches
          ? "Verified — the tag reads back exactly this record."
          : "A tag was read, but its text does not match this record.",
      );
    } catch (err) {
      setNfcError(err instanceof Error ? err.message : "No tag was read.");
    } finally {
      setNfcBusy(null);
      setNfcStatus("");
    }
  };

  const copyPayload = async () => {
    try {
      await navigator.clipboard.writeText(payload.text);
      showToast("Record text copied to the clipboard.");
    } catch {
      showToast("This browser blocked clipboard access.");
    }
  };

  /* ---------- completeness ---------- */

  const checklist = [
    profile.fullName,
    profile.birthday,
    profile.bloodType,
    profile.basalName,
    profile.basalDose,
    profile.bolusName,
    profile.bolusDose,
    profile.contacts[0]?.phone ?? "",
    profile.doctorPhone,
    profile.allergies,
  ];
  const filled = checklist.filter((value) => value.trim().length > 0).length;
  const completeness = Math.round((filled / checklist.length) * 100);

  // While a slider is moving the preview renders at fewer pixels: the canvas is
  // drawn into a 244 px frame anyway, so the loss is invisible and the drag
  // stays smooth. It snaps back to full size a moment after the last move.
  const previewWidth = scrubbing ? Math.round(PREVIEW_W * 0.42) : PREVIEW_W;
  const previewHeight = Math.round((previewWidth * out.height) / out.width);

  const noteScrub = () => {
    setScrubbing(true);
    if (scrubTimer.current) window.clearTimeout(scrubTimer.current);
    scrubTimer.current = window.setTimeout(() => setScrubbing(false), 240);
  };


  useEffect(
    () => () => {
      if (scrubTimer.current) window.clearTimeout(scrubTimer.current);
    },
    [],
  );

  // The four template thumbnails trail the live design by a beat: four extra
  // canvases redrawing on every tick was half the frame cost of a drag.
  const [thumbDesign, setThumbDesign] = useState<Design>(design);
  useEffect(() => {
    const id = window.setTimeout(() => setThumbDesign(design), 160);
    return () => window.clearTimeout(id);
  }, [design]);

  const thumbDesigns = useMemo(
    () =>
      TEMPLATES.map((template) => ({ template, design: { ...thumbDesign, template: template.id } })),
    [thumbDesign],
  );

  return (
    <div className="studio">
      <header className="studio__bar">
        <div className="studio__bar-left">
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
          <span className="studio__crumb">Studio</span>
        </div>
        <div className="studio__bar-right">
          <span className={`saved saved--${saveNote}`}>
            <span className="saved__dot" aria-hidden="true" />
            {saveNote === "saved"
              ? "Saved in this browser"
              : saveNote === "full"
                ? "Storage full — export instead"
                : saveNote === "error"
                  ? "Could not save"
                  : "Saving…"}
          </span>
          <button className="btn btn--ghost btn--sm" type="button" onClick={() => navigate("/")}>
            Landing page
          </button>
          <a className="btn btn--primary btn--sm" href="#export">
            <Icon name="download" size={16} />
            Export
          </a>
        </div>
      </header>

      <nav className="studio__nav" aria-label="Studio sections">
        {SECTIONS.map((section) => (
          <a key={section.id} href={`#${section.id}`}>
            <span>{section.n}</span>
            {section.label}
          </a>
        ))}
      </nav>

      <div className="studio__grid">
        <main className="studio__form">
          <header className="studio__intro">
            <p className="studio__kicker">SokeriID · Emergency record</p>
            <h1>Build the record a stranger reads.</h1>
            <p className="studio__lede">
              Start with a name and one person to call. Everything else is optional, stays in this
              browser, and becomes a lock screen, a wallet card and an offline tag when you export.
            </p>
            <div className="studio__start">
              <button
                className="btn btn--primary btn--sm"
                type="button"
                onClick={() => {
                  setState((s) => ({ ...s, profile: { ...SAMPLE_PROFILE } }));
                  showToast("Example record loaded — replace every field with your own.");
                  document.getElementById("identity")?.scrollIntoView({ block: "start" });
                }}
              >
                Load example
              </button>
              <button
                className="btn btn--ghost btn--sm"
                type="button"
                onClick={() => {
                  if (profile.fullName.trim() && !window.confirm("Start a blank record? The current one is stored only in this browser.")) return;
                  setState(initialState());
                  showToast("Blank record. Add a name and one contact.");
                  document.getElementById("identity")?.scrollIntoView({ block: "start" });
                  window.setTimeout(() => document.getElementById("full-name")?.focus(), 320);
                }}
              >
                Start blank
              </button>
              <a className="studio__start-link" href="#identity">
                Go to the fields <span aria-hidden="true">↓</span>
              </a>
            </div>
          </header>

          {review === "stale" || review === "unset" || warnings.length ? (
            <div className="studio__alerts">
              {review === "stale" ? (
                <Notice tone="warn" title={`This record is ${reviewAgeLabel(profile.reviewedAt)}.`}>
                  <p>
                    Last checked {formatReviewDate(profile.reviewedAt)}. Doses change: go through the
                    insulin and the contacts, then set today as the review date.
                  </p>
                  <div className="notice__actions">
                    <button
                      className="btn btn--ghost btn--xs"
                      type="button"
                      onClick={() => {
                        setProfile({ reviewedAt: todayValue() });
                        showToast("Review date set to today.");
                      }}
                    >
                      Set today
                    </button>
                    <a className="notice__link" href="#review-date">
                      Review the date field
                    </a>
                  </div>
                </Notice>
              ) : null}
              {review === "unset" ? (
                <Notice tone="warn" title="No review date yet.">
                  <p>
                    Nothing on this record says when it was last checked. A date is the difference
                    between a record someone confirmed and one nobody has looked at since.
                  </p>
                  <div className="notice__actions">
                    <button
                      className="btn btn--ghost btn--xs"
                      type="button"
                      onClick={() => {
                        setProfile({ reviewedAt: todayValue() });
                        showToast("Review date set to today.");
                      }}
                    >
                      Set today
                    </button>
                    <a className="notice__link" href="#identity">
                      Go to identity
                    </a>
                  </div>
                </Notice>
              ) : null}
              {warnings.map((warning) => (
                <Notice key={warning.key} tone={warning.tone === "warn" ? "warn" : "info"}>
                  {warning.text}
                </Notice>
              ))}
            </div>
          ) : null}
          <SectionCard
            id="identity"
            n="01"
            title="Identity"
            lead="Only what a stranger needs: who you are and what your body runs on. Nothing here is uploaded."
            aside={
              <div className="mini-actions">
                <button
                  className="btn btn--ghost btn--xs"
                  type="button"
                  onClick={() => {
                    if (!window.confirm("Delete the record stored in this browser?")) return;
                    clearState();
                    setState(initialState());
                    showToast("Record cleared from this browser.");
                  }}
                >
                  Clear
                </button>
                <button className="btn btn--ghost btn--xs" type="button" onClick={handleSaveCopy}>
                  Save copy
                </button>
                <button
                  className="btn btn--ghost btn--xs"
                  type="button"
                  onClick={() => restoreRef.current?.click()}
                >
                  Restore
                </button>
                <input
                  ref={restoreRef}
                  type="file"
                  accept="application/json,.json"
                  hidden
                  onChange={(event) => {
                    void handleRestore(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
              </div>
            }
          >
            <div className="row row--2">
              <TextField
                id="full-name"
                label="Full name"
                value={profile.fullName}
                onChange={(v) => setProfile({ fullName: v })}
                placeholder="Maya Ellison"
                maxLength={48}
                hint="Required before export. The name a responder will say out loud."
              />
              <TextField
                label="Date of birth"
                value={profile.birthday}
                onChange={(v) => setProfile({ birthday: v })}
                type="date"
                hint="Used for identification, not for any calculation."
              />
            </div>
            <div className="row row--3">
              <SelectField
                label="Blood type"
                value={profile.bloodType}
                onChange={(v) => setProfile({ bloodType: v })}
                options={[
                  { value: "", label: "Not stated" },
                  ...BLOOD_TYPES.map((b) => ({ value: b, label: b })),
                ]}
                hint="Omit it if you are unsure."
              />
              <TextField
                label="Weight"
                value={profile.weight}
                onChange={(v) => setProfile({ weight: v })}
                placeholder="61 kg"
                maxLength={14}
                hint="Optional. Helps dose calculations."
              />
              <div className="field">
                <span className="field__label">Record strength</span>
                <div className="score">
                  <div className="score__bar">
                    <span style={{ width: `${completeness}%` }} />
                  </div>
                  <span className="score__value">
                    {filled} / {checklist.length}
                  </span>
                </div>
                <span className="field__hint">
                  Fill the fields a responder would actually read.
                </span>
              </div>
            </div>
            <div className="row row--2">
              <TextField
                id="review-date"
                label="Last reviewed"
                value={profile.reviewedAt}
                onChange={(v) => setProfile({ reviewedAt: v })}
                type="date"
                hint="Printed on the lock screen, the wallet card and the tag. After twelve months the studio asks you to check the doses again."
              />
              <div className="field">
                <span className="field__label">Record age</span>
                <div className="readout">
                  <strong>{reviewAgeLabel(profile.reviewedAt)}</strong>
                </div>
                <span className="field__hint">
                  {review === "stale"
                    ? "Old enough that a dose may have changed. Check it before printing again."
                    : "A recent date is the difference between a record and a guess."}
                </span>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            id="emergency"
            n="02"
            title="Emergency wording"
            lead="The first sentence a stranger reads. Short, calm, and impossible to misread."
          >
            <TextField
              label="Headline rule"
              value={profile.alertTitle}
              onChange={(v) => setProfile({ alertTitle: v })}
              placeholder="NO INSULIN IF UNCONSCIOUS"
              maxLength={48}
              hint="Rendered in capitals. One instruction only."
            />
            <TextArea
              label="What a helper should do"
              value={profile.alertBody}
              onChange={(v) => setProfile({ alertBody: v })}
              rows={3}
              maxLength={220}
              placeholder="Severe low? If I am awake and can swallow: 15 g fast sugar, recheck in 15 min. Call emergency services."
              hint="Keep it under about 220 characters so it survives small screens."
            />
            <div className="row row--2">
              <TextField
                label="Second language"
                value={profile.altLanguage}
                onChange={(v) => setProfile({ altLanguage: v })}
                placeholder="Türkçe"
                maxLength={24}
                hint="Shown as a small label above the second block."
              />
              <TextField
                label="Headline in that language"
                value={profile.alertTitleAlt}
                onChange={(v) => setProfile({ alertTitleAlt: v })}
                placeholder="BİLİNCİN KAPALIYSA İNSÜLİN VERME"
                maxLength={48}
                hint="Rendered in capitals, under the first headline."
              />
            </div>
            <TextArea
              label="What a helper should do, in that language"
              value={profile.alertBodyAlt}
              onChange={(v) => setProfile({ alertBodyAlt: v })}
              rows={2}
              maxLength={220}
              placeholder="Şiddetli düşüş mü? Uyanıksan: 15 g hızlı şeker, 15 dakikada bir ölçüm. Acil servisi ara."
              hint="Two lines at most on the card, so keep it shorter than the first one."
            />
            <div className="row row--2">
              <Toggle
                label="Footer line"
                hint="A small line at the bottom of the card: your years with T1D, your clinic, anything stable."
                checked={design.showFooter}
                onChange={(checked) => setDesign({ showFooter: checked })}
              />
              <TextField
                label="Footer text"
                value={profile.footerNote}
                onChange={(v) => setProfile({ footerNote: v })}
                placeholder="Type 1 since 2006 · pump trained"
                maxLength={72}
              />
            </div>
            <Notice tone="warn" title="Say what not to do, not just what to do.">
              A responder who assumes fainting means low blood sugar may still reach for insulin.
              “No insulin if unconscious” is the sentence this product exists for.
            </Notice>
          </SectionCard>

          <SectionCard
            id="insulin"
            n="03"
            title="Insulin & devices"
            lead="Brand names and units exactly as they appear on your prescription. Never a guess."
          >
            <Group title="Basal insulin" hint="The long-acting background dose.">
              <div className="row row--3">
                <TextField
                  label="Name"
                  value={profile.basalName}
                  onChange={(v) => setProfile({ basalName: v })}
                  placeholder="Tresiba"
                  maxLength={28}
                />
                <TextField
                  label="Dose"
                  value={profile.basalDose}
                  onChange={(v) => setProfile({ basalDose: v })}
                  placeholder="16 u"
                  maxLength={14}
                />
                <TextField
                  label="Time"
                  value={profile.basalTime}
                  onChange={(v) => setProfile({ basalTime: v })}
                  placeholder="22:00"
                  maxLength={12}
                />
              </div>
            </Group>

            <Group title="Bolus insulin" hint="The mealtime or correction dose.">
              <div className="row row--3">
                <TextField
                  label="Name"
                  value={profile.bolusName}
                  onChange={(v) => setProfile({ bolusName: v })}
                  placeholder="NovoRapid"
                  maxLength={28}
                />
                <TextField
                  label="Dose"
                  value={profile.bolusDose}
                  onChange={(v) => setProfile({ bolusDose: v })}
                  placeholder="6 u per meal"
                  maxLength={22}
                />
                <TextField
                  label="Note"
                  value={profile.bolusNote}
                  onChange={(v) => setProfile({ bolusNote: v })}
                  placeholder="4 u if under 50 g carbs"
                  maxLength={30}
                />
              </div>
            </Group>

            <Group title="Devices" hint="If a responder finds hardware, they should know what it is.">
              <div className="row row--2">
                <TextField
                  label="Pump"
                  value={profile.pump}
                  onChange={(v) => setProfile({ pump: v })}
                  placeholder="Omnipod 5 on left arm"
                  maxLength={40}
                />
                <TextField
                  label="CGM / sensor"
                  value={profile.cgm}
                  onChange={(v) => setProfile({ cgm: v })}
                  placeholder="Dexcom G7"
                  maxLength={40}
                />
              </div>
            </Group>

            <Group title="Clinical notes" hint="Allergies, other medication, other conditions.">
              <div className="row row--3">
                <TextField
                  label="Allergies"
                  value={profile.allergies}
                  onChange={(v) => setProfile({ allergies: v })}
                  placeholder="Penicillin"
                  maxLength={60}
                />
                <TextField
                  label="Other medication"
                  value={profile.otherMeds}
                  onChange={(v) => setProfile({ otherMeds: v })}
                  placeholder="Levothyroxine 50 µg"
                  maxLength={60}
                />
                <TextField
                  label="Conditions"
                  value={profile.conditions}
                  onChange={(v) => setProfile({ conditions: v })}
                  placeholder="Coeliac disease"
                  maxLength={60}
                />
              </div>
            </Group>

            <Notice tone="info">
              The wallpaper is a static image. If your ratio or basal changes, update the record and
              export again — an out-of-date dose is worse than a missing one.
            </Notice>
          </SectionCard>

          <SectionCard
            id="contacts"
            n="04"
            title="Contacts"
            lead="Three people, in the order you want them tried. Add a relationship so a stranger knows who they are calling."
            aside={
              <button
                className="btn btn--ghost btn--xs"
                type="button"
                onClick={addContact}
                disabled={profile.contacts.length >= 3}
              >
                <Icon name="plus" size={14} /> Add contact
              </button>
            }
          >
            <div className="contacts">
              {profile.contacts.length === 0 ? (
                <p className="empty">
                  No contacts yet. A partner, a parent, a flatmate — someone who can answer
                  “what insulin does she take?”.
                </p>
              ) : null}
              {profile.contacts.map((contact, index) => (
                <div className="contact" key={contact.id}>
                  <span className="contact__index">{String(index + 1).padStart(2, "0")}</span>
                  <div className="contact__fields">
                    <TextField
                      label="Name"
                      value={contact.name}
                      onChange={(v) => updateContact(contact.id, { name: v })}
                      placeholder="Nora Ellison"
                      maxLength={34}
                    />
                    <TextField
                      label="Relationship"
                      value={contact.relation}
                      onChange={(v) => updateContact(contact.id, { relation: v })}
                      placeholder="partner"
                      maxLength={18}
                    />
                    <TextField
                      id={`contact-phone-${index}`}
                      label="Phone"
                      value={contact.phone}
                      onChange={(v) => updateContact(contact.id, { phone: v })}
                      type="tel"
                      inputMode="tel"
                      placeholder="+1 415 555 0142"
                      maxLength={22}
                    />
                  </div>
                  <div className="contact__tools">
                    <button
                      type="button"
                      className="iconbtn"
                      aria-label="Move contact up"
                      onClick={() => moveContact(index, -1)}
                      disabled={index === 0}
                    >
                      <Icon name="chevron" size={15} className="icon-flip" />
                    </button>
                    <button
                      type="button"
                      className="iconbtn"
                      aria-label="Move contact down"
                      onClick={() => moveContact(index, 1)}
                      disabled={index === profile.contacts.length - 1}
                    >
                      <Icon name="chevron" size={15} />
                    </button>
                    <button
                      type="button"
                      className="iconbtn iconbtn--danger"
                      aria-label="Remove contact"
                      onClick={() => removeContact(contact.id)}
                    >
                      <Icon name="trash" size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="row row--2">
              <TextField
                label="Clinician"
                value={profile.doctorName}
                onChange={(v) => setProfile({ doctorName: v })}
                placeholder="Dr. Alice Whitfield"
                maxLength={40}
              />
              <TextField
                label="Clinician phone"
                value={profile.doctorPhone}
                onChange={(v) => setProfile({ doctorPhone: v })}
                type="tel"
                inputMode="tel"
                placeholder="+1 415 555 0199"
                maxLength={22}
              />
            </div>
          </SectionCard>

          <SectionCard
            id="design"
            n="05"
            title="Photo & design"
            lead="Your own wallpaper, darkened only where the type needs it. Watch the preview as you go."
          >
            <div
              className={`dropzone${dragging ? " is-dragging" : ""}`}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                void handleFile(event.dataTransfer.files?.[0]);
              }}
            >
              <div className="dropzone__copy">
                <Icon name="image" size={22} />
                <div>
                  <strong>Drop a photo here</strong>
                  <p>JPG, PNG or WebP. Downscaled to 1800 px and stored in this browser only.</p>
                </div>
              </div>
              <div className="dropzone__actions">
                <button
                  className="btn btn--ghost btn--sm"
                  type="button"
                  onClick={() => fileRef.current?.click()}
                >
                  Choose file
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(event) => {
                    void handleFile(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
              </div>
              <div className="dropzone__presets">
                {WALLPAPERS.map((wallpaper) => (
                  <button
                    key={wallpaper.src}
                    type="button"
                    className={`thumb${design.wallpaperSrc === wallpaper.src ? " is-active" : ""}`}
                    onClick={() =>
                      setDesign({
                        wallpaperSrc: wallpaper.src,
                        wallpaperX: 0,
                        wallpaperY: 0,
                        wallpaperZoom: 1,
                      })
                    }
                  >
                    <img src={wallpaper.src} alt="" />
                    <span>{wallpaper.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="row row--2 row--sliders" onInput={noteScrub}>
              <SliderRow
                label="Zoom"
                value={design.wallpaperZoom}
                min={1}
                max={2.4}
                step={0.02}
                onChange={(v) => setDesign({ wallpaperZoom: v })}
                format={(v) => `${v.toFixed(2)}×`}
              />
              <SliderRow
                label="Horizontal position"
                value={design.wallpaperX}
                min={-1}
                max={1}
                step={0.02}
                onChange={(v) => setDesign({ wallpaperX: v })}
                format={(v) => (Math.abs(v) < 0.02 ? "centre" : v.toFixed(2))}
              />
              <SliderRow
                label="Vertical position"
                value={design.wallpaperY}
                min={-1}
                max={1}
                step={0.02}
                onChange={(v) => setDesign({ wallpaperY: v })}
                format={(v) => (Math.abs(v) < 0.02 ? "centre" : v.toFixed(2))}
              />
              <SliderRow
                label="Photo blur"
                value={design.blur}
                min={0}
                max={30}
                step={1}
                onChange={(v) => setDesign({ blur: v })}
                format={(v) => (v === 0 ? "off" : `${v}px`)}
              />
              <SliderRow
                label="Darkening"
                value={design.scrim}
                min={0}
                max={100}
                step={2}
                onChange={(v) => setDesign({ scrim: v })}
                format={(v) => `${v}%`}
                hint="The single most effective legibility control. Keep it above 50%."
              />
              <SliderRow
                label="Type scale"
                value={design.fontScale}
                min={0.85}
                max={1.2}
                step={0.01}
                onChange={(v) => setDesign({ fontScale: v })}
                format={(v) => `${Math.round(v * 100)}%`}
              />
            </div>

            <LegibilityCheck report={contrast} design={design} />

            <Group title="Layout" hint="Every template reflows and shrinks to fit your record.">
              <div className="template-grid">
                {thumbDesigns.map(({ template, design: thumb }) => (
                  <button
                    key={template.id}
                    type="button"
                    className={`template-pick${
                      design.template === template.id ? " is-active" : ""
                    }`}
                    onClick={() => setDesign({ template: template.id })}
                    aria-pressed={design.template === template.id}
                  >
                    <span className="template-pick__frame">
                      <LockCanvas
                        profile={profile}
                        design={thumb}
                        width={150}
                        height={Math.round((150 * out.height) / out.width)}
                      />
                    </span>
                    <span className="template-pick__name">{template.name}</span>
                    <span className="template-pick__tagline">{template.tagline}</span>
                  </button>
                ))}
              </div>
            </Group>

            <div className="row row--2">
              <div className="field">
                <span className="field__label">Panel surface</span>
                <Segmented
                  label="Panel surface"
                  value={design.surface}
                  options={SURFACES.map((s) => ({ value: s.id, label: s.name }))}
                  onChange={(v) => setDesign({ surface: v })}
                />
                <span className="field__hint">
                  {SURFACES.find((s) => s.id === design.surface)?.note}
                </span>
              </div>
              <div className="field">
                <span className="field__label">Accent</span>
                <div className="swatches">
                  {ACCENT_IDS.map((id: AccentId) => (
                    <button
                      key={id}
                      type="button"
                      className={`swatch${design.accent === id ? " is-active" : ""}`}
                      style={{ background: ACCENTS[id].hex }}
                      onClick={() => setDesign({ accent: id })}
                      aria-label={ACCENTS[id].name}
                      aria-pressed={design.accent === id}
                    />
                  ))}
                </div>
                <span className="field__hint">
                  Used for the alert bar, phone numbers and the small marks.
                </span>
              </div>
            </div>

            <div className="row row--2">
              <Toggle
                label="Reserve the clock zone"
                hint="Keeps content out of the top 30% where phones draw the time."
                checked={design.clockSafe}
                onChange={(checked) => setDesign({ clockSafe: checked })}
              />
              <Toggle
                label="Show safety guides"
                hint="Dashed lines marking the clock zone and the home-indicator area in the preview only."
                checked={design.showGuides}
                onChange={(checked) => setDesign({ showGuides: checked })}
              />
            </div>

            <Toggle
              label="QR backup"
              hint="Adds a QR of the rule, the insulins and two phone numbers — for phones that cannot read a tag."
              checked={design.showQr}
              onChange={(checked) => setDesign({ showQr: checked })}
            />
          </SectionCard>

          <SectionCard
            id="export"
            n="06"
            title="Export & NFC"
            lead="A wallpaper at your phone's exact pixel size, a wallet card, and an offline tag."
          >
            <div className="row row--2">
              <SelectField
                label="Device"
                value={design.device}
                onChange={(v) => setDesign({ device: v })}
                options={DEVICES.map((device) => ({ value: device.id, label: device.name }))}
                hint={
                  preset.id === "custom"
                    ? "Type any size below."
                    : `${preset.w} × ${preset.h} px · ${preset.group}`
                }
              />
              <div className="field">
                <span className="field__label">Output</span>
                <div className="readout">
                  <strong>
                    {out.width} × {out.height}
                  </strong>
                  <span>{(out.width * out.height) / 1_000_000 > 1 ? `${(((out.width * out.height) / 1_000_000)).toFixed(1)} MP` : `${Math.round((out.width * out.height) / 1000)}k px`}</span>
                </div>
                <span className="field__hint">
                  Rendered on this device at full resolution, then downloaded as PNG.
                </span>
              </div>
            </div>

            {preset.id === "custom" ? (
              <div className="row row--2">
                <TextField
                  label="Width (px)"
                  value={String(design.customWidth)}
                  onChange={(v) => setDesign({ customWidth: Number(v.replace(/\D/g, "")) || 0 })}
                  inputMode="numeric"
                  maxLength={5}
                />
                <TextField
                  label="Height (px)"
                  value={String(design.customHeight)}
                  onChange={(v) => setDesign({ customHeight: Number(v.replace(/\D/g, "")) || 0 })}
                  inputMode="numeric"
                  maxLength={5}
                />
              </div>
            ) : null}

            <div className="export-actions">
              <button className="btn btn--primary" type="button" onClick={handleDownload} disabled={busy !== null}>
                <Icon name="download" size={17} />
                {busy === "png" ? "Rendering…" : "Download wallpaper"}
              </button>
              {canShareFiles() ? (
                <button className="btn btn--ghost" type="button" onClick={handleShare} disabled={busy !== null}>
                  <Icon name="share" size={17} />
                  Share
                </button>
              ) : null}
              <button className="btn btn--ghost" type="button" onClick={handleCard} disabled={busy !== null}>
                <Icon name="layers" size={17} />
                {busy === "card" ? "Rendering…" : "Wallet card"}
              </button>
              <button className="btn btn--ghost" type="button" onClick={handlePrint} disabled={busy !== null}>
                <Icon name="print" size={17} />
                {busy === "print" ? "Laying out…" : "Print sheet (A4)"}
              </button>
            </div>
            <p className="fineprint">
              Keep a copy: phones occasionally reset wallpapers after a major update.
            </p>

            <Group title="Put it on your phone" hint="The step people skip.">
              <div className="row row--2">
                <div className="guide">
                  <span className="guide__title">iPhone</span>
                  <ol>
                    <li>Save the PNG to Photos.</li>
                    <li>Settings → Wallpaper → Add New Wallpaper → Photos.</li>
                    <li>Turn Depth Effect off if it pushes the card behind the clock.</li>
                    <li>Set it on the lock screen, then look at it with the phone locked.</li>
                  </ol>
                </div>
                <div className="guide">
                  <span className="guide__title">Android</span>
                  <ol>
                    <li>Save the PNG, long-press the home screen, then Wallpaper.</li>
                    <li>Pick the image and choose “Lock screen” only.</li>
                    <li>If the clock covers the card, raise Darkening and export again.</li>
                    <li>Check it in daylight: can you read the rule at arm's length?</li>
                  </ol>
                </div>
              </div>
              <Notice tone="info" title="Also fill in the phone's own Medical ID.">
                iOS: Health → Medical ID. Android: Settings → Safety &amp; emergency. SokeriID is a
                visible record; the system one is what responders are trained to look for.
              </Notice>
            </Group>

            <Group
              title="The 60-second stranger test"
              hint="Hand the locked phone to someone who has never seen this record. Say nothing, and time them."
            >
              <ol className="drill-steps">
                <li>“You find me like this. What do you do?”</li>
                <li>They read the rule out loud in under ten seconds.</li>
                <li>They find one phone number and start dialling it.</li>
                <li>They say whether to give insulin — and the answer is no.</li>
              </ol>
              <div className="mini-actions">
                <button
                  className="btn btn--ghost btn--sm"
                  type="button"
                  onClick={() => setDrill("pass")}
                >
                  <Icon name="check" size={16} /> Passed
                </button>
                <button
                  className="btn btn--ghost btn--sm"
                  type="button"
                  onClick={() => setDrill("needs-work")}
                >
                  Needs work
                </button>
              </div>
              <p className="fineprint">
                {drill
                  ? `Last run ${formatReviewDate(drill.at)} — ${
                      drill.result === "pass"
                        ? "passed."
                        : "needs work. Shorten the headline and try someone else."
                    }`
                  : "Not run yet. It is the only test that measures the record rather than the design."}
              </p>
            </Group>

            <Group
              title="Other people"
              hint="Records for the rest of the household. One is active at a time; the others wait here, in this browser."
            >
              <div className="mini-actions">
                <button className="btn btn--ghost btn--sm" type="button" onClick={keepRecord}>
                  Keep a copy of this record
                </button>
              </div>
              {records.length ? (
                <ul className="record-list">
                  {records.map((record) => (
                    <li key={record.id}>
                      <span className="record-list__name">{record.label}</span>
                      <span className="record-list__meta">
                        {record.profile.basalName || "no basal"} ·{" "}
                        {reviewAgeLabel(record.profile.reviewedAt)}
                      </span>
                      <button
                        className="btn btn--ghost btn--xs"
                        type="button"
                        onClick={() => switchRecord(record.id)}
                      >
                        Edit
                      </button>
                      <button
                        className="btn btn--ghost btn--xs"
                        type="button"
                        onClick={() => removeRecord(record.id)}
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="fineprint">
                  Only this record is stored. A second one stays on this device and is never
                  uploaded.
                </p>
              )}
            </Group>

            <div className="nfc-panel">
              <div className="nfc-panel__head">
                <span className="nfc-panel__title">
                  <Icon name="nfc" size={18} /> Offline medical ID tag
                </span>
                <span className={`pillpill${support.supported ? " is-ok" : ""}`}>
                  {support.supported ? "Web NFC available" : "Read-only on this device"}
                </span>
              </div>

              <Notice tone={support.supported ? "ok" : "warn"} title={support.title}>
                {support.detail}
              </Notice>

              <div className="tag-picker">
                {TAGS.map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    className={`tag-option${nfc.tag === tag.id ? " is-active" : ""}`}
                    onClick={() => {
                      setNfc({ tag: tag.id });
                      setWriteConfirmed(false);
                    }}
                    aria-pressed={nfc.tag === tag.id}
                  >
                    <span className="tag-option__name">{tag.name}</span>
                    <span className="tag-option__cap">{tag.capacity} bytes</span>
                    <span className="tag-option__note">{tag.note}</span>
                    {tag.id === "ntag215" ? (
                      <span className="tag-option__fit is-ok">recommended</span>
                    ) : null}
                  </button>
                ))}
              </div>

              <Toggle
                label="Clinical detail"
                hint="Other medication, conditions and the clinician — added when the tag still has room. Allergies are always attempted first."
                checked={nfc.includeClinical}
                onChange={(checked) => {
                  setNfc({ includeClinical: checked });
                  setWriteConfirmed(false);
                }}
              />

              <div className="payload">
                <div className="payload__head">
                  <span className="payload__label">Plain text NDEF · UTF-8 · English</span>
                  <button className="btn btn--ghost btn--xs" type="button" onClick={copyPayload}>
                    Copy
                  </button>
                </div>
                <pre className="payload__body">{payload.text}</pre>
                <div className={`meter meter--${!fits ? "over" : metrics.ratio > 0.85 ? "tight" : "ok"}`}>
                  <span style={{ width: `${Math.min(100, metrics.ratio * 100)}%` }} />
                </div>
                <div className="payload__foot">
                  <span>
                    ≈ {formatBytes(metrics.total)} of {formatBytes(metrics.capacity)} on{" "}
                    {nfc.tag.toUpperCase()}
                  </span>
                  <span>{payload.text.split("\n").length} lines · text/plain</span>
                </div>
              </div>
              <div className="payload__plan">
                <p className="payload__label">On this tag ({plan.included.length})</p>
                <ul className="payload__lines">
                  {plan.included.map((line) => (
                    <li key={line.key}>{line.label}</li>
                  ))}
                </ul>
                {plan.dropped.length ? (
                  <>
                    <p className="payload__label">Left out ({plan.dropped.length})</p>
                    <ul className="payload__lines is-dropped">
                      {plan.dropped.map((line) => (
                        <li key={line.key}>{line.label}</li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="payload__label">Everything in the record fits this tag.</p>
                )}
              </div>
              <p className="fineprint">
                The tag is filled in priority order: the rule, the insulins and two contacts first,
                then the rest until the next line no longer fits. What is listed as left out is on
                the wallpaper and the card, but not on the tag.
              </p>

              {!fits ? (
                <Notice tone="warn" title="The essentials alone do not fit this tag.">
                  Choose NTAG215 or NTAG216. A 144-byte NTAG213 cannot hold a readable medical
                  record.
                </Notice>
              ) : null}

              <label className="confirm">
                <input
                  type="checkbox"
                  checked={writeConfirmed}
                  onChange={(event) => setWriteConfirmed(event.target.checked)}
                />
                <span>
                  I have read what this tag will and will not contain
                  {plan.dropped.length
                    ? " — " +
                      plan.dropped.length +
                      (plan.dropped.length === 1 ? " line" : " lines") +
                      " left out"
                    : ""}
                  .
                </span>
              </label>

              <div className="export-actions">
                <button
                  className="btn btn--primary"
                  type="button"
                  onClick={handleWrite}
                  disabled={!canWrite || nfcBusy !== null}
                >
                  <Icon name="nfc" size={17} />
                  {nfcBusy === "write" ? "Waiting for a tag…" : "Write tag"}
                </button>
                <button
                  className="btn btn--ghost"
                  type="button"
                  onClick={handleVerify}
                  disabled={!support.supported || nfcBusy !== null}
                >
                  <Icon name="check" size={17} />
                  {nfcBusy === "read" ? "Reading…" : "Verify tag"}
                </button>
              </div>

              {nfcStatus ? <p className="nfc-status">{nfcStatus}</p> : null}
              {nfcError ? <Notice tone="warn" title="That did not work">{nfcError}</Notice> : null}
              {verified ? <Notice tone="ok">{verified}</Notice> : null}

              <ol className="nfc-steps">
                <li>Buy NTAG213, 215 or 216 stickers — the plain white 25 mm ones are fine.</li>
                <li>Turn NFC on, then tap Write and hold the tag against the phone's antenna.</li>
                <li>Run Verify to read it back before the tag goes behind your bank card.</li>
                <li>
                  Optionally lock the tag with a tag-writing app. Locking is permanent — the record
                  can never be changed afterwards.
                </li>
              </ol>
            </div>
          </SectionCard>

          <p className="studio__legal">
            SokeriID renders a static image and writes a passive tag. It is not a medical device, it
            does not call anyone, and it cannot verify your doses. In an emergency, call your local
            emergency number.{" "}
            <button className="linkbtn" type="button" onClick={() => navigate("/legal")}>
              Legal &amp; privacy
            </button>
          </p>
        </main>

        <aside className="studio__preview">
          <button
            className="preview-toggle"
            type="button"
            aria-expanded={previewOpen}
            aria-controls="live-preview"
            onClick={() => setPreviewOpen((open) => !open)}
          >
            <span>Live preview</span>
            <span className="preview-toggle__meta">
              {out.width} × {out.height} · {previewOpen ? "Hide" : "Show"}
            </span>
          </button>
          {previewOpen ? (
          <div className="preview" id="live-preview">
            <div className="preview__head">
              <span className="preview__title">Live preview</span>
              <span className="preview__res">
                {out.width} × {out.height}
              </span>
            </div>

            <div className="preview__stage">
              <DeviceFrame
                width={244}
                ratio={out.width / out.height}
                chrome={showClock}
                className={design.surface === "paper" ? "is-paper" : ""}
              >
                <LockCanvas
                  profile={profile}
                  design={design}
                  width={previewWidth}
                  height={previewHeight}
                  live
                  onContrast={scrubbing ? undefined : setContrast}
                />
              </DeviceFrame>
            </div>

            <div className="preview__tools">
              <Segmented
                label="Template"
                value={design.template}
                options={TEMPLATES.map((t) => ({ value: t.id, label: t.name }))}
                onChange={(v) => setDesign({ template: v })}
              />
              <div className="preview__row">
                <Segmented
                  label="Surface"
                  value={design.surface}
                  options={[
                    { value: "ink", label: "Ink" },
                    { value: "paper", label: "Paper" },
                  ]}
                  onChange={(v) => setDesign({ surface: v })}
                />
                <button
                  type="button"
                  className={`chipbtn${showClock ? " is-active" : ""}`}
                  onClick={() => setShowClock((v) => !v)}
                  aria-pressed={showClock}
                >
                  <Icon name="clock" size={15} /> Clock
                </button>
              </div>
              <a className="btn btn--primary btn--block" href="#export">
                <Icon name="download" size={17} />
                Finish in Export
              </a>
              <p className="preview__note">
                Same canvas as the export — what you see is the PNG, minus the clock. Wallpaper,
                wallet card and tag are exported in step 06.
              </p>
            </div>
          </div>
          ) : null}
        </aside>
      </div>

      {toast ? <div className="toast">{toast}</div> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Small layout helpers
 * ------------------------------------------------------------------ */

function LegibilityCheck({ report, design }: { report: ContrastReport | null; design: Design }) {
  if (!report) return null;
  const ratio = Math.min(report.body, report.muted);
  const tone = ratio >= 4.5 ? "ok" : ratio >= 3 ? "warn" : "bad";
  const grade =
    ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : ratio >= 3 ? "AA for large text only" : "below AA";
  return (
    <div className={`contrast contrast--${tone}`}>
      <div className="contrast__head">
        <span className="contrast__title">Panel legibility</span>
        <span className="contrast__ratio">
          {ratio.toFixed(1)}:1 · {grade}
        </span>
      </div>
      <span className="contrast__meter" aria-hidden="true">
        <span
          className="contrast__fill"
          style={{ width: `${Math.min(100, (ratio / 7) * 100)}%` }}
        />
      </span>
      <p className="contrast__note">
        {tone === "ok"
          ? `Body ${report.body.toFixed(1)}:1, labels ${report.muted.toFixed(
              1,
            )}:1 against the glass as rendered.`
          : `Body ${report.body.toFixed(1)}:1, labels ${report.muted.toFixed(
              1,
            )}:1 — under the 4.5:1 a stranger needs at a glance. Raise Darkening from ${
              design.scrim
            }%, add photo blur, or switch the panel surface.`}
      </p>
    </div>
  );
}

function SectionCard({
  id,
  n,
  title,
  lead,
  children,
  aside,
}: {
  id: string;
  n: string;
  title: string;
  lead: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <section className="card" id={id}>
      <header className="card__head">
        <span className="card__n">{n}</span>
        <div className="card__titles">
          <h2>{title}</h2>
          <p>{lead}</p>
        </div>
        {aside ? <div className="card__aside">{aside}</div> : null}
      </header>
      <div className="card__body">{children}</div>
    </section>
  );
}

function Group({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="group">
      <div className="group__head">
        <h3>{title}</h3>
        {hint ? <p>{hint}</p> : null}
      </div>
      <div className="group__body">{children}</div>
    </div>
  );
}
