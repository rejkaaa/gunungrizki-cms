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
  AlignLeft,
  ArrowDown,
  ArrowUp,
  Check,
  Info,
  Mail,
  Phone,
  Plus,
  Trash2,
  TriangleAlert,
  Type,
} from "lucide-react";
import type { PageBlockProps } from "@/features/pages/page-layout";
import { InspectorSection } from "./InspectorSection";
import { ToggleRow } from "./typography-controls";
import styles from "./form-inspector.module.css";

/**
 * Panel pengaturan blok Formulir (`form`) di Page Builder.
 *
 * - Bentuk data TIDAK berubah: `props.actionUrl`, `props.submitLabel`,
 *   `props.fields[]` dengan `name`, `label`, `type`, `required`.
 * - Nama teknis (`name`) kolom yang sudah ada tidak pernah diubah; kolom baru
 *   mendapat `kolom_N` terkecil yang belum dipakai.
 * - Validasi final tetap di API (`page-layout.util.ts`); peringatan di sini
 *   hanya petunjuk visual dan tidak menghalangi penyimpanan.
 * - Urutan kolom = urutan array `fields` (juga urutan di website).
 */

const MAX_FIELDS = 12;
const LIMITS = { actionUrl: 1000, submitLabel: 60, label: 80, consentText: 200, privacyUrl: 500 } as const;
const CONFIRM_MS = 3500;

const FIELD_TYPES = [
  { value: "text", label: "Teks", Icon: Type },
  { value: "email", label: "Email", Icon: Mail },
  { value: "tel", label: "Telepon", Icon: Phone },
  { value: "textarea", label: "Paragraf", Icon: AlignLeft },
] as const;

type FieldRecord = Record<string, unknown>;
type FieldPatch = Partial<{ label: string; type: string; required: boolean }>;

const cx = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(" ");
const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const isRecord = (v: unknown): v is FieldRecord =>
  Boolean(v) && typeof v === "object" && !Array.isArray(v);

/* ------------------------------------------------------------------ */
/* Aturan turunan (mengikuti safeFormAction di server)                 */
/* ------------------------------------------------------------------ */

type UrlState = "empty" | "internal" | "https" | "bad";

function urlState(raw: string): UrlState {
  const value = raw.trim();
  if (!value) return "empty";
  if (value.startsWith("//")) return "bad";
  if (value.startsWith("/")) return "internal";
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname ? "https" : "bad";
  } catch {
    return "bad";
  }
}

/** Angka N terkecil agar `kolom_N` belum dipakai kolom mana pun. */
function nextFieldNumber(fields: FieldRecord[]) {
  const used = new Set(fields.map((field) => str(field.name)));
  let n = 1;
  while (used.has(`kolom_${n}`)) n += 1;
  return n;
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
  value,
  max,
  placeholder,
  inputMode,
  describedBy,
  onChange,
  children,
}: {
  id: string;
  label: string;
  value: string;
  max: number;
  placeholder?: string;
  inputMode?: "text" | "url";
  describedBy?: string;
  onChange: (value: string) => void;
  children?: ReactNode;
}) {
  return (
    <div className={styles.field}>
      <div className={styles.label}>
        <label htmlFor={id}>{label}</label>
        <Counter length={value.length} max={max} />
      </div>
      <input
        id={id}
        className={styles.input}
        type="text"
        inputMode={inputMode}
        autoComplete="off"
        spellCheck={false}
        value={value}
        maxLength={max}
        placeholder={placeholder}
        aria-describedby={describedBy}
        onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
      />
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Satu kolom                                                          */
/* ------------------------------------------------------------------ */

function FieldRow({
  baseId,
  index,
  total,
  field,
  duplicateName,
  entering,
  moved,
  confirming,
  registerMoveButton,
  onPatch,
  onMove,
  onDelete,
}: {
  baseId: string;
  index: number;
  total: number;
  field: FieldRecord;
  duplicateName: boolean;
  entering: boolean;
  moved: boolean;
  confirming: boolean;
  registerMoveButton: (dir: "up" | "down", el: HTMLButtonElement | null) => void;
  onPatch: (patch: FieldPatch) => void;
  onMove: (dir: -1 | 1) => void;
  onDelete: () => void;
}) {
  const label = str(field.label);
  const type = str(field.type) || "text";
  const required = field.required === true;
  const shown = label.trim() || `Kolom ${index + 1}`;
  const labelId = `${baseId}-label`;

  return (
    <li className={cx(styles.row, entering && styles.enter, moved && styles.moved)}>
      <div className={styles.rowTop}>
        <span className={styles.index} aria-hidden="true">
          {index + 1}
        </span>
        <label className={styles.rowLabel} htmlFor={labelId}>
          Label kolom <span className={styles.visuallyHidden}>{index + 1}</span>
        </label>
        <Counter length={label.length} max={LIMITS.label} />
        <span className={styles.move}>
          <button
            type="button"
            className={styles.iconButton}
            ref={(el) => registerMoveButton("up", el)}
            aria-label={`Naikkan ${shown}`}
            disabled={index === 0}
            onClick={() => onMove(-1)}
          >
            <ArrowUp size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.iconButton}
            ref={(el) => registerMoveButton("down", el)}
            aria-label={`Turunkan ${shown}`}
            disabled={index === total - 1}
            onClick={() => onMove(1)}
          >
            <ArrowDown size={14} aria-hidden="true" />
          </button>
        </span>
      </div>

      <input
        id={labelId}
        className={styles.input}
        type="text"
        autoComplete="off"
        value={label}
        maxLength={LIMITS.label}
        placeholder="Mis. Nama lengkap"
        onChange={(event: ChangeEvent<HTMLInputElement>) => onPatch({ label: event.target.value })}
      />

      {(!label.trim() || duplicateName) && (
        <div className={styles.notes} role="status">
          {!label.trim() && (
            <p className={styles.note}>
              <TriangleAlert size={13} aria-hidden="true" />
              <span>Label kosong. Kolom tampil tanpa judul.</span>
            </p>
          )}
          {duplicateName && (
            <p className={styles.note}>
              <TriangleAlert size={13} aria-hidden="true" />
              <span>
                Nama teknis <code>{str(field.name)}</code> sama dengan kolom lain. Isi kedua kolom bisa saling
                menimpa saat dikirim.
              </span>
            </p>
          )}
        </div>
      )}

      <fieldset className={styles.types}>
        <legend className={styles.visuallyHidden}>Jenis kolom {shown}</legend>
        {FIELD_TYPES.map(({ value, label: typeLabel, Icon }) => (
          <label className={styles.typeOpt} key={value}>
            <input
              type="radio"
              className={styles.typeInput}
              name={`${baseId}-type`}
              value={value}
              checked={type === value}
              onChange={() => onPatch({ type: value })}
            />
            <span className={styles.typeFace}>
              <Icon size={15} aria-hidden="true" />
              {typeLabel}
            </span>
          </label>
        ))}
      </fieldset>

      <div className={styles.rowFoot}>
        <label className={styles.switch}>
          <input
            type="checkbox"
            role="switch"
            className={styles.switchInput}
            checked={required}
            onChange={(event: ChangeEvent<HTMLInputElement>) => onPatch({ required: event.target.checked })}
          />
          <span className={styles.track} aria-hidden="true" />
              <span>Wajib diisi</span>
        </label>
        <button
          type="button"
          className={cx(styles.delete, confirming && styles.deleteConfirm)}
          aria-label={confirming ? `Konfirmasi hapus kolom ${shown}` : `Hapus kolom ${shown}`}
          onClick={onDelete}
        >
          <Trash2 size={14} aria-hidden="true" />
          <span>{confirming ? "Yakin hapus?" : "Hapus"}</span>
        </button>
      </div>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* Komponen utama                                                      */
/* ------------------------------------------------------------------ */

type PendingFocus =
  | { kind: "label"; id: string }
  | { kind: "move"; id: string; dir: -1 | 1 }
  | { kind: "add" };

export function FormInspector({
  props,
  onPropsChange,
}: {
  props: PageBlockProps;
  onPropsChange: (partial: PageBlockProps) => void;
}) {
  const uid = useId().replace(/:/g, "");
  const rawFields: unknown[] = Array.isArray(props.fields) ? props.fields : [];
  const fields = rawFields.map((item) => (isRecord(item) ? item : {}));
  const full = fields.length >= MAX_FIELDS;

  /* ID internal tiap baris (tidak disimpan): menjaga fokus & animasi saat urutan berubah. */
  const seq = useRef(0);
  const idsRef = useRef<string[]>([]);
  while (idsRef.current.length < fields.length) idsRef.current.push(`f${seq.current++}`);
  if (idsRef.current.length > fields.length) idsRef.current.length = fields.length;
  const ids = idsRef.current;

  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [enterId, setEnterId] = useState<string | null>(null);
  const [movedId, setMovedId] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");

  const confirmTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const movedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const announceTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const moveButtons = useRef<Record<string, HTMLButtonElement | null>>({});
  const addButton = useRef<HTMLButtonElement | null>(null);
  const pendingFocus = useRef<PendingFocus | null>(null);
  useEffect(
    () => () => {
      clearTimeout(confirmTimer.current);
      clearTimeout(movedTimer.current);
      clearTimeout(announceTimer.current);
    },
    [],
  );

  /* Fokus setelah susunan berubah: tombol urutan tetap di kolom yang dipindah; kolom baru ke labelnya. */
  useLayoutEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    pendingFocus.current = null;
    if (target.kind === "add") {
      addButton.current?.focus();
    } else if (target.kind === "label") {
      const input = document.getElementById(`${uid}-${target.id}-label`) as HTMLInputElement | null;
      input?.focus();
      input?.select();
    } else {
      const primary = moveButtons.current[`${target.id}:${target.dir < 0 ? "up" : "down"}`];
      const fallback = moveButtons.current[`${target.id}:${target.dir < 0 ? "down" : "up"}`];
      (primary && !primary.disabled ? primary : fallback)?.focus();
    }
  });

  const say = (text: string) => {
    setAnnounce("");
    clearTimeout(announceTimer.current);
    announceTimer.current = setTimeout(() => setAnnounce(text), 30);
  };
  const labelAt = (index: number) => str(fields[index]?.label).trim() || `Kolom ${index + 1}`;

  const nameCount = new Map<string, number>();
  fields.forEach((field) => {
    const name = str(field.name);
    if (name) nameCount.set(name, (nameCount.get(name) ?? 0) + 1);
  });

  const patchField = (index: number, patch: FieldPatch) => {
    onPropsChange({
      fields: rawFields.map((entry, i) => (i === index ? { ...(isRecord(entry) ? entry : {}), ...patch } : entry)),
    });
  };

  const moveField = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= rawFields.length) return;
    const nextFields = [...rawFields];
    [nextFields[index], nextFields[target]] = [nextFields[target], nextFields[index]];
    const nextIds = [...ids];
    [nextIds[index], nextIds[target]] = [nextIds[target], nextIds[index]];
    const id = ids[index];
    idsRef.current = nextIds;
    pendingFocus.current = { kind: "move", id, dir };
    setMovedId(id);
    clearTimeout(movedTimer.current);
    movedTimer.current = setTimeout(() => setMovedId(null), 1200);
    onPropsChange({ fields: nextFields });
    say(`${labelAt(index)} dipindah ke posisi ${target + 1} dari ${rawFields.length}`);
  };

  const addField = () => {
    if (full) return;
    const n = nextFieldNumber(fields);
    const id = `f${seq.current++}`;
    idsRef.current = [...ids, id];
    setEnterId(id);
    pendingFocus.current = { kind: "label", id };
    onPropsChange({
      fields: [...rawFields, { name: `kolom_${n}`, label: `Kolom ${n}`, type: "text", required: false }],
    });
    say("Kolom baru ditambahkan");
  };

  const deleteField = (index: number) => {
    const id = ids[index];
    if (confirmId !== id) {
      setConfirmId(id);
      clearTimeout(confirmTimer.current);
      confirmTimer.current = setTimeout(() => setConfirmId(null), CONFIRM_MS);
      return;
    }
    clearTimeout(confirmTimer.current);
    setConfirmId(null);
    const name = labelAt(index);
    const nextFields = rawFields.filter((_, i) => i !== index);
    const nextIds = ids.filter((_, i) => i !== index);
    idsRef.current = nextIds;
    const focusId = nextIds[Math.min(index, nextIds.length - 1)];
    pendingFocus.current = focusId ? { kind: "label", id: focusId } : { kind: "add" };
    onPropsChange({ fields: nextFields });
    say(`${name} dihapus`);
  };

  /* --- turunan: alamat tujuan --- */
  const actionUrl = str(props.actionUrl);
  const url = urlState(actionUrl);
  const urlMsgId = `${uid}-url-msg`;

  return (
    <div className={styles.root}>
      <header className={styles.intro}>
        <p>
          Pengunjung mengisi kolom di bawah, lalu data dikirim ke alamat tujuan yang Anda atur. Kiriman tidak
          disimpan di CMS ini.
        </p>
      </header>

      {/* ---------------- Pengiriman ---------------- */}
      <InspectorSection
        id="form.submission"
        title="Submission"
        action={
          <span className={styles.method} title="Metode pengiriman tetap">
            POST
          </span>
        }
      >
        <TextField
          id={`${uid}-url`}
          label="URL tujuan"
          value={actionUrl}
          max={LIMITS.actionUrl}
          inputMode="url"
          placeholder="https://layanan-anda/kirim atau /kontak/kirim"
          describedBy={urlMsgId}
          onChange={(v) => onPropsChange({ actionUrl: v })}
        >
          <div
            id={urlMsgId}
            className={cx(
              styles.status,
              url === "empty" && styles.statusWarn,
              url === "bad" && styles.statusWarn,
              (url === "https" || url === "internal") && styles.statusOk,
            )}
            aria-live="polite"
          >
            {url === "empty" && (
              <>
                <Info size={14} aria-hidden="true" />
                <span>
                  Pengiriman publik belum aktif sampai alamat diisi
                  <small>Kolom tetap tampil di website, tetapi tombol kirim nonaktif.</small>
                </span>
              </>
            )}
            {url === "https" && (
              <>
                <Check size={14} aria-hidden="true" />
                <span>Alamat HTTPS dikenali. Formulir dikirim dengan metode POST.</span>
              </>
            )}
            {url === "internal" && (
              <>
                <Check size={14} aria-hidden="true" />
                <span>Path internal dikenali. Formulir dikirim dengan metode POST ke situs ini.</span>
              </>
            )}
            {url === "bad" && (
              <>
                <TriangleAlert size={14} aria-hidden="true" />
                <span>
                  Alamat belum bisa dipakai
                  <small>
                    Gunakan URL HTTPS (https://…) atau path internal (/alamat). Alamat http:// dan //… tidak
                    diterima server.
                  </small>
                </span>
              </>
            )}
          </div>
        </TextField>
      </InspectorSection>

      {/* ---------------- Kolom ---------------- */}
      <InspectorSection
        id="form.fields"
        title="Form fields"
        action={
          <span className={cx(styles.count, full && styles.countFull)}>
            {fields.length}/{MAX_FIELDS}
            <span className={styles.visuallyHidden}> kolom</span>
          </span>
        }
      >
        <p className={styles.help}>Urutan di sini sama dengan urutan di website. Gunakan panah untuk memindahkan.</p>

        {fields.length === 0 ? (
          <div className={styles.empty}>
            <strong>Belum ada kolom</strong>
            <p>Formulir tidak akan tampil di website publik sampai ada setidaknya satu kolom.</p>
          </div>
        ) : (
          <ul className={styles.list}>
            {fields.map((field, index) => {
              const id = ids[index];
              return (
                <FieldRow
                  key={id}
                  baseId={`${uid}-${id}`}
                  index={index}
                  total={fields.length}
                  field={field}
                  duplicateName={(nameCount.get(str(field.name)) ?? 0) > 1}
                  entering={enterId === id}
                  moved={movedId === id}
                  confirming={confirmId === id}
                  registerMoveButton={(dir, el) => {
                    moveButtons.current[`${id}:${dir}`] = el;
                  }}
                  onPatch={(patch) => patchField(index, patch)}
                  onMove={(dir) => moveField(index, dir)}
                  onDelete={() => deleteField(index)}
                />
              );
            })}
          </ul>
        )}

        <div>
          <button type="button" className={styles.add} ref={addButton} disabled={full} onClick={addField}>
            <Plus size={15} aria-hidden="true" /> Tambah kolom
          </button>
          {full && <p className={styles.limit}>Batas {MAX_FIELDS} kolom tercapai. Hapus satu untuk menambah.</p>}
        </div>
      </InspectorSection>

      {/* ---------------- Persetujuan data pribadi ---------------- */}
      <InspectorSection
        id="form.consent"
        title="Privacy consent"
        defaultOpen={props.consentEnabled === true}
        summary={props.consentEnabled === true ? "Aktif" : "Nonaktif"}
      >
        <p className={styles.help}>
          Menambah kotak centang wajib di atas tombol kirim, dengan tautan ke kebijakan privasi.
          Formulir yang mengumpulkan data pribadi sebaiknya memakainya.
        </p>
        <ToggleRow
          label="Minta persetujuan"
          checked={props.consentEnabled === true}
          onChange={(v) => onPropsChange({ consentEnabled: v })}
        />
        {props.consentEnabled === true && (
          <>
            <TextField
              id={`${uid}-consent-text`}
              label="Teks persetujuan"
              value={str(props.consentText)}
              max={LIMITS.consentText}
              placeholder="Saya menyetujui data saya diproses untuk menanggapi permintaan ini sesuai"
              onChange={(v) => onPropsChange({ consentText: v })}
            />
            <TextField
              id={`${uid}-privacy-url`}
              label="Tautan kebijakan privasi"
              value={str(props.privacyUrl)}
              max={LIMITS.privacyUrl}
              placeholder="/kebijakan-privasi"
              inputMode="url"
              onChange={(v) => onPropsChange({ privacyUrl: v })}
            />
          </>
        )}
      </InspectorSection>

      {/* ---------------- Tombol kirim ---------------- */}
      <InspectorSection id="form.submit" title="Submit button">
        <TextField
          id={`${uid}-submit`}
          label="Label tombol"
          value={str(props.submitLabel)}
          max={LIMITS.submitLabel}
          placeholder="Kirim"
          onChange={(v) => onPropsChange({ submitLabel: v })}
        />
      </InspectorSection>

      <div className={styles.visuallyHidden} role="status" aria-live="polite">
        {announce}
      </div>
    </div>
  );
}

