import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Info,
  MapPin,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import type { PageBlockProps } from "@/features/pages/page-layout";
import { InspectorSection } from "./InspectorSection";
import styles from "./office-locations-inspector.module.css";

/**
 * Form tab "Konten" untuk blok Jaringan Kantor (`office-locations`).
 *
 * - Bentuk data TIDAK berubah: `props.title`, `props.description`, `props.locations[]`
 *   dengan `id`, `name`, `address`, `latitude`, `longitude`, `hours`, `whatsapp`.
 * - Koordinat tetap disimpan sebagai string (nilai lama berupa angka tetap terbaca).
 * - Validasi final tetap di API; peringatan di sini hanya petunjuk visual.
 * - Urutan kantor = urutan array `locations` (juga urutan di website).
 */

const MAX_OFFICES = 5;
const LIMITS = {
  title: 120,
  description: 500,
  name: 100,
  address: 600,
  hours: 160,
  whatsapp: 30,
} as const;
const CONFIRM_MS = 3500;
const COORD_HINT =
  "Di Google Maps, klik kanan titik kantor lalu klik angka koordinat untuk menyalin.";

type OfficeRecord = Record<string, unknown>;
type FieldKey = "name" | "address" | "latitude" | "longitude" | "hours" | "whatsapp";
type Patch = Partial<Record<FieldKey, string>>;
type Tone = "ok" | "warn" | "empty";

const cx = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(" ");
const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const officeKey = (office: OfficeRecord, index: number) => str(office.id) || `idx-${index}`;
const safeId = (s: string) => s.replace(/[^\w-]/g, "");

/* ------------------------------------------------------------------ */
/* Aturan turunan (mengikuti perilaku normalizeOfficeLocations)        */
/* ------------------------------------------------------------------ */

const toNumber = (v: string) => (v.trim() !== "" && Number.isFinite(Number(v)) ? Number(v) : null);
const latValid = (v: string) => {
  const n = toNumber(v);
  return n !== null && Math.abs(n) <= 90;
};
const lngValid = (v: string) => {
  const n = toNumber(v);
  return n !== null && Math.abs(n) <= 180;
};

type CoordState = "coords" | "address" | "ignored";
function coordState(lat: string, lng: string): CoordState {
  if (latValid(lat) && lngValid(lng)) return "coords";
  if (lat === "" && lng === "") return "address";
  return "ignored";
}

const waDigits = (v: string) => v.replace(/\D/g, "");
const waValid = (digits: string) => digits.length >= 8 && digits.length <= 20;

/** Menerima "-6.98, 110.42", "(-6.98, 110.42)", "-6.98 110.42", "-6,98 110,42". */
const COORD_PAIR = /^\(?\s*(-?\d+(?:[.,]\d+)?)(?:\s*;\s*|\s*,\s+|\s+|,)(-?\d+(?:[.,]\d+)?)\s*\)?$/;
function parseCoordPair(raw: string): { latitude: string; longitude: string } | null {
  const match = raw.trim().replace(/°/g, "").match(COORD_PAIR);
  if (!match) return null;
  return {
    latitude: match[1].replace(",", "."),
    longitude: match[2].replace(",", "."),
  };
}

/* ------------------------------------------------------------------ */
/* Komponen kecil                                                      */
/* ------------------------------------------------------------------ */

function Counter({ length, max }: { length: number; max: number }) {
  const visible = length >= Math.ceil(max * 0.8);
  return (
    <span
      className={cx(styles.counter, visible && styles.counterOn, visible && length >= max && styles.counterMax)}
      aria-hidden="true"
    >
      {visible ? `${length}/${max}` : ""}
    </span>
  );
}

function TextField({
  id,
  label,
  optional,
  value,
  max,
  multiline,
  rows,
  placeholder,
  type,
  inputMode,
  onChange,
  children,
}: {
  id: string;
  label: string;
  optional?: boolean;
  value: string;
  max: number;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
  type?: "text" | "tel";
  inputMode?: "text" | "tel";
  onChange: (value: string) => void;
  children?: ReactNode;
}) {
  return (
    <div className={styles.field}>
      <div className={styles.label}>
        <label htmlFor={id}>
          {label}
          {optional ? <em> (opsional)</em> : null}
        </label>
        <Counter length={value.length} max={max} />
      </div>
      {multiline ? (
        <textarea
          id={id}
          className={styles.textarea}
          rows={rows ?? 3}
          value={value}
          maxLength={max}
          placeholder={placeholder}
          onChange={(event: ChangeEvent<HTMLTextAreaElement>) => onChange(event.target.value)}
        />
      ) : (
        <input
          id={id}
          className={styles.input}
          type={type ?? "text"}
          inputMode={inputMode}
          value={value}
          maxLength={max}
          placeholder={placeholder}
          onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
        />
      )}
      {children}
    </div>
  );
}

function Chip({ tone, label }: { tone: Tone; label: string }) {
  const sr = tone === "ok" ? "lengkap" : tone === "warn" ? "perlu dicek" : "kosong";
  return (
    <span className={cx(styles.chip, tone === "ok" && styles.chipOk, tone === "warn" && styles.chipWarn)}>
      <i aria-hidden="true" />
      {label}
      <span className={styles.visuallyHidden}> {sr}</span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Satu kantor (akordeon)                                              */
/* ------------------------------------------------------------------ */

function OfficeCard({
  uid,
  officeId,
  index,
  total,
  office,
  open,
  entering,
  moved,
  confirming,
  registerMoveButton,
  onToggle,
  onPatch,
  onMove,
  onDelete,
}: {
  uid: string;
  officeId: string;
  index: number;
  total: number;
  office: OfficeRecord;
  open: boolean;
  entering: boolean;
  moved: boolean;
  confirming: boolean;
  registerMoveButton: (dir: "up" | "down", el: HTMLButtonElement | null) => void;
  onToggle: () => void;
  onPatch: (patch: Patch) => void;
  onMove: (dir: -1 | 1) => void;
  onDelete: () => void;
}) {
  const name = str(office.name);
  const address = str(office.address);
  const latitude = str(office.latitude);
  const longitude = str(office.longitude);
  const hours = str(office.hours);
  const whatsapp = str(office.whatsapp);

  const [paste, setPaste] = useState("");
  const [pasteMsg, setPasteMsg] = useState<{ tone: "info" | "ok" | "err"; text: string }>({
    tone: "info",
    text: COORD_HINT,
  });
  const [flash, setFlash] = useState(false);
  const pastedRef = useRef(false);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(flashTimer.current), []);

  const label = name.trim() || `Kantor ${index + 1}`;
  const baseId = `${uid}-${safeId(officeId)}`;
  const toggleId = `${baseId}-toggle`;
  const panelId = `${baseId}-panel`;

  /* --- turunan --- */
  const cs = coordState(latitude, longitude);
  const digits = waDigits(whatsapp);
  const addressTone: Tone = address.trim() ? "ok" : "warn";
  const coordTone: Tone = cs === "coords" ? "ok" : cs === "ignored" ? "warn" : "empty";
  const waTone: Tone = !digits ? "empty" : waValid(digits) ? "ok" : "warn";
  const missing = [!name.trim() && "Nama", !address.trim() && "Alamat"].filter(Boolean) as string[];

  const applyPaste = (raw: string, final: boolean) => {
    if (!raw.trim()) {
      setPasteMsg({ tone: "info", text: COORD_HINT });
      return;
    }
    const pair = parseCoordPair(raw);
    if (pair) {
      onPatch(pair);
      setPaste("");
      setPasteMsg({ tone: "ok", text: `Terisi otomatis: ${pair.latitude} ; ${pair.longitude}` });
      setFlash(true);
      clearTimeout(flashTimer.current);
      flashTimer.current = setTimeout(() => setFlash(false), 1300);
    } else if (final) {
      setPasteMsg({ tone: "err", text: "Format belum dikenali. Contoh: -6.98, 110.42" });
    }
  };

  const mapsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.trim())}`;
  const tip = digits.startsWith("0") ? " Awali dengan kode negara, mis. 62812…" : "";

  return (
    <li className={cx(styles.office, open && styles.officeOpen, entering && styles.enter, moved && styles.moved)}>
      <div className={styles.head}>
        <button
          type="button"
          id={toggleId}
          className={styles.toggle}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
        >
          <span className={styles.index}>{index + 1}</span>
          <span className={styles.meta}>
            <span className={cx(styles.name, !name.trim() && styles.nameEmpty)}>
              {name.trim() || "Lokasi tanpa nama"}
            </span>
            <span className={styles.chips}>
              <Chip tone={addressTone} label="Alamat" />
              <Chip tone={coordTone} label="Koordinat" />
              <Chip tone={waTone} label="WA" />
            </span>
          </span>
        </button>
        <span className={styles.move}>
          <button
            type="button"
            className={styles.iconButton}
            ref={(el) => registerMoveButton("up", el)}
            aria-label={`Move ${label} up`}
            disabled={index === 0}
            onClick={() => onMove(-1)}
          >
            <ArrowUp size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.iconButton}
            ref={(el) => registerMoveButton("down", el)}
            aria-label={`Move ${label} down`}
            disabled={index === total - 1}
            onClick={() => onMove(1)}
          >
            <ArrowDown size={14} aria-hidden="true" />
          </button>
        </span>
      </div>

      <div className={styles.body} id={panelId} role="region" aria-labelledby={toggleId}>
        {/* `inert` dipasang lewat ref agar kompatibel dengan React 18 maupun 19. */}
        <div
          className={styles.inner}
          ref={(el) => {
            if (el) el.toggleAttribute("inert", !open);
          }}
        >
          <div className={styles.pad}>
            {missing.length > 0 && (
              <div className={styles.alert} role="status">
                <TriangleAlert size={14} aria-hidden="true" />
                <span>
                  {missing.join(" dan ")} belum diisi. Kantor ini tidak akan tampil di website publik.
                </span>
              </div>
            )}

            <TextField
              id={`${baseId}-name`}
              label="Nama kantor"
              value={name}
              max={LIMITS.name}
              onChange={(v) => onPatch({ name: v })}
            />
            <TextField
              id={`${baseId}-address`}
              label="Alamat lengkap"
              value={address}
              max={LIMITS.address}
              multiline
              onChange={(v) => onPatch({ address: v })}
            />

            <div className={styles.coords}>
              <div className={styles.coordsHead}>
                <strong>Lokasi peta</strong>
                {address.trim() ? (
                  <a className={styles.mapsLink} href={mapsHref} target="_blank" rel="noopener noreferrer">
                    Cari di Google Maps <ExternalLink size={12} aria-hidden="true" />
                  </a>
                ) : (
                  <span className={styles.mapsLink} aria-disabled="true" title="Isi alamat terlebih dahulu">
                    Cari di Google Maps <ExternalLink size={12} aria-hidden="true" />
                  </span>
                )}
              </div>

              <div className={styles.field}>
                <div className={styles.label}>
                  <label htmlFor={`${baseId}-paste`}>Tempel koordinat</label>
                </div>
                <input
                  id={`${baseId}-paste`}
                  className={styles.input}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="-6.9800, 110.4200"
                  value={paste}
                  aria-describedby={`${baseId}-paste-msg`}
                  onPaste={() => {
                    pastedRef.current = true;
                  }}
                  onChange={(event) => {
                    const value = event.target.value;
                    setPaste(value);
                    applyPaste(value, pastedRef.current);
                    pastedRef.current = false;
                  }}
                  onBlur={() => applyPaste(paste, true)}
                />
                <p
                  id={`${baseId}-paste-msg`}
                  className={cx(
                    styles.pasteMsg,
                    pasteMsg.tone === "ok" && styles.pasteOk,
                    pasteMsg.tone === "err" && styles.pasteErr,
                  )}
                  aria-live="polite"
                >
                  {pasteMsg.text}
                </p>
              </div>

              <div className={styles.two}>
                <div className={styles.field}>
                  <div className={styles.label}>
                    <label htmlFor={`${baseId}-lat`}>Latitude</label>
                  </div>
                  <input
                    id={`${baseId}-lat`}
                    className={cx(styles.input, flash && styles.flash)}
                    type="number"
                    inputMode="decimal"
                    min={-90}
                    max={90}
                    step="any"
                    value={latitude}
                    placeholder="-6.98"
                    onChange={(event) => onPatch({ latitude: event.target.value })}
                  />
                  <span className={styles.range}>−90 hingga 90</span>
                </div>
                <div className={styles.field}>
                  <div className={styles.label}>
                    <label htmlFor={`${baseId}-lng`}>Longitude</label>
                  </div>
                  <input
                    id={`${baseId}-lng`}
                    className={cx(styles.input, flash && styles.flash)}
                    type="number"
                    inputMode="decimal"
                    min={-180}
                    max={180}
                    step="any"
                    value={longitude}
                    placeholder="110.42"
                    onChange={(event) => onPatch({ longitude: event.target.value })}
                  />
                  <span className={styles.range}>−180 hingga 180</span>
                </div>
              </div>

              <div aria-live="polite">
                {cs === "coords" && (
                  <div className={cx(styles.status, styles.statusOk)}>
                    <Check size={14} aria-hidden="true" />
                    <span>Peta memakai koordinat</span>
                  </div>
                )}
                {cs === "address" && (
                  <div className={styles.status}>
                    <Info size={14} aria-hidden="true" />
                    <span>
                      Map uses the address (may be ambiguous)
                      <small>Isi koordinat agar pin dan petunjuk arah tepat.</small>
                    </span>
                  </div>
                )}
                {cs === "ignored" && (
                  <div className={cx(styles.status, styles.statusWarn)}>
                    <TriangleAlert size={14} aria-hidden="true" />
                    <span>
                      One coordinate is missing; both are ignored
                      <small>
                        {[
                          latitude !== "" && !latValid(latitude) && "Latitude harus −90 sampai 90.",
                          longitude !== "" && !lngValid(longitude) && "Longitude harus −180 sampai 180.",
                        ]
                          .filter(Boolean)
                          .join(" ") || "Peta kembali memakai alamat."}
                      </small>
                    </span>
                  </div>
                )}
              </div>
            </div>

            <TextField
              id={`${baseId}-hours`}
              label="Jam operasional"
              optional
              value={hours}
              max={LIMITS.hours}
              placeholder="Senin–Jumat, 08.00–15.00"
              onChange={(v) => onPatch({ hours: v })}
            />

            <TextField
              id={`${baseId}-wa`}
              label="WhatsApp"
              optional
              type="tel"
              inputMode="tel"
              value={whatsapp}
              max={LIMITS.whatsapp}
              placeholder="62812..."
              onChange={(v) => onPatch({ whatsapp: v })}
            >
              <p
                className={cx(styles.waHint, waTone === "ok" && styles.waOk, waTone === "warn" && styles.waWarn)}
                aria-live="polite"
              >
                {waTone === "ok" ? (
                  <Check size={12} aria-hidden="true" />
                ) : waTone === "warn" ? (
                  <TriangleAlert size={12} aria-hidden="true" />
                ) : (
                  <Info size={12} aria-hidden="true" />
                )}
                <span>
                  {!digits && "Opsional. Tanpa nomor, tombol WhatsApp tidak ditampilkan."}
                  {digits && waValid(digits) && (
                    <>
                      Tautan memakai <b>{digits}</b> ({digits.length} digit).{tip}
                    </>
                  )}
                  {digits && !waValid(digits) && (
                    <>
                      Tautan tidak dibuat: <b>{digits}</b> hanya {digits.length} digit. Perlu 8–20 digit.{tip}
                    </>
                  )}
                </span>
              </p>
            </TextField>

            <div className={styles.rowAction}>
              <button
                type="button"
                className={cx(styles.delete, confirming && styles.deleteConfirm)}
                onClick={onDelete}
              >
                <Trash2 size={14} aria-hidden="true" />
                <span>{confirming ? "Yakin hapus?" : "Hapus lokasi"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* Komponen utama                                                      */
/* ------------------------------------------------------------------ */

export function OfficeLocationsInspector({
  props,
  onPropsChange,
}: {
  props: PageBlockProps;
  onPropsChange: (partial: PageBlockProps) => void;
}) {
  const uid = useId().replace(/:/g, "");
  const offices = Array.isArray(props.locations)
    ? props.locations.filter(
        (office): office is OfficeRecord =>
          Boolean(office) && typeof office === "object" && !Array.isArray(office),
      )
    : [];
  const keys = offices.map(officeKey);
  const full = offices.length >= MAX_OFFICES;

  const [openKey, setOpenKey] = useState<string | null>(() => keys[0] ?? null);
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const [enterKey, setEnterKey] = useState<string | null>(null);
  const [movedKey, setMovedKey] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");

  const confirmTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const movedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const moveButtons = useRef<Record<string, HTMLButtonElement | null>>({});
  const pendingMoveFocus = useRef<{ key: string; dir: -1 | 1 } | null>(null);
  const pendingNameFocus = useRef<string | null>(null);
  useEffect(
    () => () => {
      clearTimeout(confirmTimer.current);
      clearTimeout(movedTimer.current);
    },
    [],
  );

  /* Fokus setelah susunan berubah: tombol urutan tetap di kantor yang dipindah; kantor baru ke kolom nama. */
  useLayoutEffect(() => {
    const move = pendingMoveFocus.current;
    if (move) {
      pendingMoveFocus.current = null;
      const primary = moveButtons.current[`${move.key}:${move.dir < 0 ? "up" : "down"}`];
      const fallback = moveButtons.current[`${move.key}:${move.dir < 0 ? "down" : "up"}`];
      (primary && !primary.disabled ? primary : fallback)?.focus();
    }
    const nameKey = pendingNameFocus.current;
    if (nameKey) {
      pendingNameFocus.current = null;
      const input = document.getElementById(`${uid}-${safeId(nameKey)}-name`) as HTMLInputElement | null;
      input?.focus();
      input?.select();
    }
  });

  const say = (text: string) => {
    setAnnounce("");
    window.setTimeout(() => setAnnounce(text), 30);
  };
  const labelAt = (index: number) => str(offices[index]?.name).trim() || `Kantor ${index + 1}`;

  const patchOffice = (index: number, patch: Patch) => {
    onPropsChange({
      locations: offices.map((office, i) => (i === index ? { ...office, ...patch } : office)),
    });
  };

  const moveOffice = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= offices.length) return;
    const next = [...offices];
    [next[index], next[target]] = [next[target], next[index]];
    const key = keys[index];
    pendingMoveFocus.current = { key, dir };
    setMovedKey(key);
    clearTimeout(movedTimer.current);
    movedTimer.current = setTimeout(() => setMovedKey(null), 1200);
    onPropsChange({ locations: next });
    say(`${labelAt(index)} dipindah ke posisi ${target + 1} dari ${offices.length}`);
  };

  const addOffice = () => {
    if (full) return;
    const id = crypto.randomUUID();
    onPropsChange({
      locations: [
        ...offices,
        { id, name: "Kantor baru", address: "", latitude: "", longitude: "", hours: "", whatsapp: "" },
      ],
    });
    setOpenKey(id);
    setEnterKey(id);
    pendingNameFocus.current = id;
    say("Kantor baru ditambahkan");
  };

  const deleteOffice = (index: number) => {
    const key = keys[index];
    if (confirmKey !== key) {
      setConfirmKey(key);
      clearTimeout(confirmTimer.current);
      confirmTimer.current = setTimeout(() => setConfirmKey(null), CONFIRM_MS);
      return;
    }
    clearTimeout(confirmTimer.current);
    setConfirmKey(null);
    const name = labelAt(index);
    const next = offices.filter((_, i) => i !== index);
    if (openKey === key) setOpenKey(next.length ? officeKey(next[Math.min(index, next.length - 1)], Math.min(index, next.length - 1)) : null);
    onPropsChange({ locations: next });
    say(`${name} dihapus`);
  };

  return (
    <div className={styles.root}>
      <InspectorSection id="offices.display" title="Display">
        <TextField
          id={`${uid}-title`}
          label="Judul tampilan"
          value={str(props.title)}
          max={LIMITS.title}
          onChange={(v) => onPropsChange({ title: v })}
        />
        <TextField
          id={`${uid}-description`}
          label="Deskripsi"
          value={str(props.description)}
          max={LIMITS.description}
          multiline
          onChange={(v) => onPropsChange({ description: v })}
        />
      </InspectorSection>

      <InspectorSection
        id="offices.list"
        title="Office locations"
        action={
          <span className={cx(styles.count, full && styles.countFull)}>
            {offices.length}/{MAX_OFFICES}
            <span className={styles.visuallyHidden}> locations</span>
          </span>
        }
      >
        <p className={styles.help}>
          Urutan di sini sama dengan urutan di website. Gunakan panah untuk memindahkan.
        </p>

      <ul className={styles.list}>
        {offices.map((office, index) => {
          const key = keys[index];
          return (
            <OfficeCard
              key={key}
              uid={uid}
              officeId={key}
              index={index}
              total={offices.length}
              office={office}
              open={openKey === key}
              entering={enterKey === key}
              moved={movedKey === key}
              confirming={confirmKey === key}
              registerMoveButton={(dir, el) => {
                moveButtons.current[`${key}:${dir}`] = el;
              }}
              onToggle={() => setOpenKey((cur) => (cur === key ? null : key))}
              onPatch={(patch) => patchOffice(index, patch)}
              onMove={(dir) => moveOffice(index, dir)}
              onDelete={() => deleteOffice(index)}
            />
          );
        })}
      </ul>

      <div>
        <button type="button" className={styles.add} disabled={full} onClick={addOffice}>
          <MapPin size={15} aria-hidden="true" /> Tambah lokasi
        </button>
        {full && <p className={styles.limit}>Batas {MAX_OFFICES} kantor tercapai. Hapus satu untuk menambah.</p>}
      </div>
      </InspectorSection>

      <div className={styles.visuallyHidden} role="status" aria-live="polite">
        {announce}
      </div>
    </div>
  );
}
