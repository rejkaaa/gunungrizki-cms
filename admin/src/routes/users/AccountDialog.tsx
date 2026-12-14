import { SelectControl } from "@/components/ui/SelectControl";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { KeyRound, X } from "lucide-react";
import type { ManagedUser, UserRole } from "@/features/users/useUsers";
import { getApiErrorMessage } from "@/lib/api";
import s from "./UserManagementPage.module.css";

export type AccountDialogMode =
  | { type: "create" }
  | { type: "edit"; user: ManagedUser; canChangeRole: boolean }
  | { type: "reset"; user: ManagedUser };

export type AccountFormValue =
  | { name: string; username: string; email: string; role: UserRole; password: string }
  | { name: string; username: string; role?: UserRole }
  | { newPassword: string };

type AccountDialogProps = {
  mode: AccountDialogMode;
  pending: boolean;
  onClose: () => void;
  onSubmit: (value: AccountFormValue) => Promise<void>;
};

export function AccountDialog({ mode, pending, onClose, onSubmit }: AccountDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(mode.type === "edit" ? mode.user.name : "");
  const [username, setUsername] = useState(mode.type === "edit" ? mode.user.username : "");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>(mode.type === "edit" ? mode.user.role : "EDITOR");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    const dialogElement = dialogRef.current;
    if (dialogElement && !dialogElement.open) dialogElement.showModal();
    return () => {
      if (dialogElement?.open) dialogElement.close();
    };
  }, []);

  const title =
    mode.type === "create"
      ? "Add account"
      : mode.type === "edit"
        ? "Edit account"
        : "Reset password";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    if ((mode.type === "create" || mode.type === "reset") && password !== confirmPassword) {
      setFormError("Konfirmasi kata sandi belum sama.");
      return;
    }

    try {
      if (mode.type === "create") {
        await onSubmit({
          name: name.trim(),
          username: username.trim().toLowerCase(),
          email: email.trim(),
          role,
          password,
        });
      } else if (mode.type === "edit") {
        await onSubmit({
          name: name.trim(),
          username: username.trim().toLowerCase(),
          ...(mode.canChangeRole ? { role } : {}),
        });
      } else {
        await onSubmit({ newPassword: password });
      }
      onClose();
    } catch (error) {
      setFormError(getApiErrorMessage(error));
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={s.dialog}
      aria-labelledby="account-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onClose();
      }}
    >
      <div className={s.dialogHeader}>
        <div>
          <h2 id="account-dialog-title">{title}</h2>
          <p>
            {mode.type === "create"
              ? "Buat akses CMS untuk anggota tim."
              : mode.type === "edit"
                ? "Ubah username, nama, atau tingkat akses akun ini."
                : `Atur kata sandi baru untuk ${mode.user.name}.`}
          </p>
        </div>
        <button type="button" className={s.closeButton} onClick={onClose} disabled={pending} aria-label="Close dialog">
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      {mode.type === "reset" ? (
        <form className={s.form} onSubmit={submit}>
          <div className={s.sessionNotice}>
            <KeyRound size={16} aria-hidden="true" />
            <p>Reset mencabut seluruh sesi masuk akun ini, termasuk token akses yang sedang aktif.</p>
          </div>
          <PasswordFields
            password={password}
            confirmPassword={confirmPassword}
            setPassword={setPassword}
            setConfirmPassword={setConfirmPassword}
            idPrefix="reset"
          />
          {formError && <p className={s.formError} role="alert">{formError}</p>}
          <FormActions pending={pending} onClose={onClose} submitLabel="Save password" />
        </form>
      ) : (
        <form className={s.form} onSubmit={submit}>
          <label className={s.field}>
            <span>Username</span>
            <input
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              minLength={3}
              maxLength={32}
              pattern="[A-Za-z0-9][A-Za-z0-9._-]{1,30}[A-Za-z0-9]"
              title="3–32 karakter: huruf, angka, titik, garis bawah, atau tanda hubung. Awali dan akhiri dengan huruf atau angka."
              value={username}
              onChange={(event) => setUsername(event.target.value.toLowerCase())}
              placeholder="nama.pengguna"
            />
            <small>Username ini digunakan untuk masuk ke CMS.</small>
          </label>
          {mode.type === "edit" && (
            <div className={s.readOnlyEmail}>
              <span>Account email</span>
              <strong>{mode.user.email}</strong>
              <small>Email tidak dapat diubah dari halaman ini.</small>
            </div>
          )}
          {mode.type === "create" && (
            <label className={s.field}>
              <span>Email</span>
              <input
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nama@gunungrizki.co.id"
              />
            </label>
          )}
          <label className={s.field}>
            <span>Full name</span>
            <input
              type="text"
              autoComplete="name"
              required
              minLength={3}
              maxLength={100}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Team member name"
            />
          </label>
          <label className={s.field}>
            <span>Role</span>
            <SelectControl
              value={role}
              disabled={mode.type === "edit" && !mode.canChangeRole}
              onChange={(event) => setRole(event.target.value as UserRole)}
            >
              <option value="EDITOR">Editor</option>
              <option value="ADMIN">Administrator</option>
            </SelectControl>
            {mode.type === "edit" && !mode.canChangeRole && (
              <small>Akun sendiri atau administrator aktif terakhir tidak dapat mengubah peran.</small>
            )}
          </label>
          {mode.type === "create" && (
            <PasswordFields
              password={password}
              confirmPassword={confirmPassword}
              setPassword={setPassword}
              setConfirmPassword={setConfirmPassword}
              idPrefix="create"
            />
          )}
          {formError && <p className={s.formError} role="alert">{formError}</p>}
          <FormActions
            pending={pending}
            onClose={onClose}
            submitLabel={mode.type === "create" ? "Buat akun" : "Simpan perubahan"}
          />
        </form>
      )}
    </dialog>
  );
}

function PasswordFields({
  password,
  confirmPassword,
  setPassword,
  setConfirmPassword,
  idPrefix,
}: {
  password: string;
  confirmPassword: string;
  setPassword: (value: string) => void;
  setConfirmPassword: (value: string) => void;
  idPrefix: string;
}) {
  return (
    <>
      <label className={s.field}>
        <span>New password</span>
        <input
          id={`${idPrefix}-password`}
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
          maxLength={72}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-describedby={`${idPrefix}-password-help`}
        />
        <small id={`${idPrefix}-password-help`}>Gunakan 12–72 karakter, tidak mudah ditebak, dan tanpa username atau email.</small>
      </label>
      <label className={s.field}>
        <span>Confirm password</span>
        <input
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
          maxLength={72}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
        />
      </label>
    </>
  );
}

function FormActions({
  pending,
  onClose,
  submitLabel,
}: {
  pending: boolean;
  onClose: () => void;
  submitLabel: string;
}) {
  return (
    <div className={s.formActions}>
      <button type="button" className={s.secondaryButton} onClick={onClose} disabled={pending}>
        Cancel
      </button>
      <button type="submit" className={s.primaryButton} disabled={pending}>
        {pending ? "Saving…" : submitLabel}
      </button>
    </div>
  );
}
