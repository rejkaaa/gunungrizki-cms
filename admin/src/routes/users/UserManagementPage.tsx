import { SelectControl } from "@/components/ui/SelectControl";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import {
  ChevronDown,
  KeyRound,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  UserRoundPlus,
  UserRoundX,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/AuthContext";
import {
  useCreateUser,
  useResetUserPassword,
  useUpdateUser,
  useUsers,
  type ManagedUser,
  type UserRole,
} from "@/features/users/useUsers";
import { getApiErrorMessage } from "@/lib/api";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { AccountDialog, type AccountDialogMode, type AccountFormValue } from "./AccountDialog";
import s from "./UserManagementPage.module.css";

type StatusFilter = "all" | "active" | "inactive";
type RoleFilter = "all" | UserRole;
type AccountMenuPosition = { userId: string; top: number; left: number };

const ANGKA = new Intl.NumberFormat("id-ID");
const TANGGAL = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
const WAKTU = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
});

function namaPeran(role: UserRole) {
  return role === "ADMIN" ? "Administrator" : "Editor";
}

function tanggal(iso: string) {
  return TANGGAL.format(new Date(iso));
}

function terakhirMasuk(iso: string | null) {
  if (!iso) return "Belum pernah";

  const waktu = new Date(iso);
  const sekarang = new Date();
  const hariIni = new Date(sekarang.getFullYear(), sekarang.getMonth(), sekarang.getDate());
  const tanggalMasuk = new Date(waktu.getFullYear(), waktu.getMonth(), waktu.getDate());
  const jarakHari = Math.round((hariIni.getTime() - tanggalMasuk.getTime()) / 86_400_000);

  if (jarakHari === 0) return `Hari ini, ${WAKTU.format(waktu)}`;
  if (jarakHari === 1) return `Kemarin, ${WAKTU.format(waktu)}`;
  if (jarakHari > 1 && jarakHari < 7) return `${jarakHari} hari lalu`;
  return tanggal(iso);
}

function inisial(nama: string) {
  return nama
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((bagian) => bagian[0])
    .join("")
    .toLocaleUpperCase("id-ID");
}

export function UserManagementPage() {
  const { user: penggunaSaatIni, updateProfile } = useAuth();
  const { data: users, isLoading, isError, error, refetch } = useUsers();
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const resetPassword = useResetUserPassword();
  const confirm = useConfirm();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [visibleLimit, setVisibleLimit] = useState(40);
  const [accountMenu, setAccountMenu] = useState<AccountMenuPosition | null>(null);
  const [dialog, setDialog] = useState<AccountDialogMode | null>(null);
  const actionTriggerRefs = useRef(new Map<string, HTMLButtonElement>());
  const actionMenuRef = useRef<HTMLDivElement>(null);

  const daftarPengguna = useMemo(() => users ?? [], [users]);
  const adminAktif = daftarPengguna.filter(
    (akun) => akun.role === "ADMIN" && akun.isActive,
  ).length;

  const cakupanPengguna = useMemo(() => {
    const kataKunci = search.trim().toLocaleLowerCase("id-ID");

    return daftarPengguna.filter((akun) => {
      const cocokKataKunci =
        !kataKunci ||
        akun.name.toLocaleLowerCase("id-ID").includes(kataKunci) ||
        akun.username.toLocaleLowerCase("id-ID").includes(kataKunci) ||
        akun.email.toLocaleLowerCase("id-ID").includes(kataKunci);
      const cocokPeran = roleFilter === "all" || akun.role === roleFilter;
      return cocokKataKunci && cocokPeran;
    });
  }, [daftarPengguna, roleFilter, search]);

  const jumlahAktif = cakupanPengguna.filter((akun) => akun.isActive).length;
  const jumlahNonaktif = cakupanPengguna.length - jumlahAktif;
  const hasilFilter = cakupanPengguna.filter((akun) => {
    if (statusFilter === "active") return akun.isActive;
    if (statusFilter === "inactive") return !akun.isActive;
    return true;
  });
  const penggunaTerlihat = hasilFilter.slice(0, visibleLimit);
  const sedangMenyimpan =
    createUser.isPending || updateUser.isPending || resetPassword.isPending;

  useEffect(() => {
    if (!accountMenu) return;

    const trigger = actionTriggerRefs.current.get(accountMenu.userId);
    const positionMenuAndFocus = () => {
      const menuRect = actionMenuRef.current?.getBoundingClientRect();
      const triggerRect = trigger?.getBoundingClientRect();
      if (menuRect && triggerRect && menuRect.bottom > window.innerHeight - 12) {
        const nextTop = Math.max(12, triggerRect.top - menuRect.height - 8);
        if (nextTop !== accountMenu.top) {
          setAccountMenu((current) => current?.userId === accountMenu.userId
            ? { ...current, top: nextTop }
            : current);
        }
      }
      actionMenuRef.current?.querySelector<HTMLElement>('[role="menuitem"]:not([disabled])')?.focus();
    };
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (actionMenuRef.current?.contains(target) || trigger?.contains(target)) return;
      setAccountMenu(null);
    };
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Tab") {
        setAccountMenu(null);
        return;
      }
      if (event.key !== "Escape") return;
      event.preventDefault();
      setAccountMenu(null);
      trigger?.focus();
    };
    const closeOnViewportChange = () => setAccountMenu(null);

    const frame = requestAnimationFrame(positionMenuAndFocus);
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    document.addEventListener("keydown", closeOnEscape);
    window.addEventListener("scroll", closeOnViewportChange, true);
    window.addEventListener("resize", closeOnViewportChange);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
      document.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("scroll", closeOnViewportChange, true);
      window.removeEventListener("resize", closeOnViewportChange);
    };
  }, [accountMenu]);

  function toggleAccountMenu(userId: string) {
    if (accountMenu?.userId === userId) {
      setAccountMenu(null);
      return;
    }

    const trigger = actionTriggerRefs.current.get(userId);
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const menuWidth = Math.min(264, window.innerWidth - 24);
    const left = Math.max(12, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 12));
    const top = rect.bottom + 8;

    setAccountMenu({ userId, top, left });
  }

  function handleAccountMenuKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const items = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])'),
    );
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    let nextIndex: number | null = null;

    if (event.key === "ArrowDown") nextIndex = (currentIndex + 1) % items.length;
    if (event.key === "ArrowUp") nextIndex = (currentIndex - 1 + items.length) % items.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = items.length - 1;

    if (nextIndex !== null && items.length > 0) {
      event.preventDefault();
      items[nextIndex]?.focus();
    }
  }

  const accountMenuUser = accountMenu
    ? daftarPengguna.find((akun) => akun.id === accountMenu.userId) ?? null
    : null;
  const accountMenuCanChangeRole = accountMenuUser
    ? accountMenuUser.id !== penggunaSaatIni?.id &&
      !(accountMenuUser.role === "ADMIN" && accountMenuUser.isActive && adminAktif <= 1)
    : false;
  const accountMenuBlockedReason = accountMenuUser
    ? alasanTidakBisaMenonaktifkan(accountMenuUser)
    : "";

  function ubahPencarian(value: string) {
    setAccountMenu(null);
    setSearch(value);
    setVisibleLimit(40);
  }

  function ubahFilterStatus(value: StatusFilter) {
    setAccountMenu(null);
    setStatusFilter(value);
    setVisibleLimit(40);
  }

  function ubahFilterPeran(value: RoleFilter) {
    setAccountMenu(null);
    setRoleFilter(value);
    setVisibleLimit(40);
  }

  async function simpanDialog(value: AccountFormValue) {
    if (!dialog) return;

    if (dialog.type === "create") {
      await createUser.mutateAsync(value as Extract<AccountFormValue, { email: string }>);
      toast.success("Akun baru berhasil dibuat");
      return;
    }

    if (dialog.type === "edit") {
      const data = value as Extract<AccountFormValue, { name: string }>;
      await updateUser.mutateAsync({
        id: dialog.user.id,
        name: data.name,
        username: data.username,
        ...(data.role ? { role: data.role } : {}),
      });
      if (dialog.user.id === penggunaSaatIni?.id) {
        updateProfile({ name: data.name, username: data.username });
      }
      toast.success("Perubahan akun berhasil disimpan");
      return;
    }

    await resetPassword.mutateAsync({
      id: dialog.user.id,
      newPassword: (value as Extract<AccountFormValue, { newPassword: string }>).newPassword,
    });
    toast.success("Kata sandi diubah dan seluruh sesi dicabut");
  }

  async function ubahStatus(akun: ManagedUser, aktifBerikutnya: boolean) {
    const disetujui = await confirm({
      judul: aktifBerikutnya ? "Aktifkan akun?" : "Nonaktifkan akun?",
      pesan: aktifBerikutnya
        ? `Akun ${akun.name} akan dapat masuk ke CMS kembali.`
        : `Akun ${akun.name} tidak dapat masuk selama dinonaktifkan. Seluruh sesi dan token aksesnya akan langsung dicabut. Riwayat kontennya tetap tersimpan.`,
      teksSetuju: aktifBerikutnya ? "Aktifkan akun" : "Nonaktifkan akun",
      berbahaya: !aktifBerikutnya,
    });

    if (!disetujui) return;

    try {
      await updateUser.mutateAsync({ id: akun.id, isActive: aktifBerikutnya });
      toast.success(aktifBerikutnya ? "Akun berhasil diaktifkan" : "Akun berhasil dinonaktifkan");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  function alasanTidakBisaMenonaktifkan(akun: ManagedUser) {
    if (akun.id === penggunaSaatIni?.id) return "Akun Anda sendiri tidak dapat dinonaktifkan.";
    if (akun.role === "ADMIN" && akun.isActive && adminAktif <= 1) {
      return "Setidaknya satu administrator aktif harus tetap tersedia.";
    }
    return "";
  }

  return (
    <main className={s.page} data-ui="user-manager">
      <div className={s.workspace}>
        <header className={s.header}>
          <div className={s.headerCopy}>
            <h1>User management</h1>
            <p>Atur akses admin dan editor yang dapat masuk ke CMS.</p>
          </div>
          <button
            type="button"
            className={s.primaryButton}
            onClick={() => setDialog({ type: "create" })}
          >
            <UserRoundPlus size={17} aria-hidden="true" />
            Add account
          </button>
        </header>

        <div className={s.tabs} role="tablist" aria-label="Filter account status">
          {([
            ["all", "All", cakupanPengguna.length],
            ["active", "Active", jumlahAktif],
            ["inactive", "Inactive", jumlahNonaktif],
          ] as const).map(([value, label, count]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={statusFilter === value}
              className={s.tab}
              onClick={() => ubahFilterStatus(value)}
            >
              {label}<span>{isLoading ? "â€”" : ANGKA.format(count)}</span>
            </button>
          ))}
        </div>

        <section className={s.directory} aria-label="Account directory">
          <div className={s.toolbar}>
            <label className={s.search}>
              <Search size={16} aria-hidden="true" />
              <span className={s.visuallyHidden}>Search by name, username, or email</span>
              <input
                type="search"
                value={search}
                onChange={(event) => ubahPencarian(event.target.value)}
                placeholder="Search by name, username, or email"
              />
            </label>
            <label className={s.roleFilter}>
              <span className={s.visuallyHidden}>Filter by role</span>
              <SelectControl
                value={roleFilter}
                onChange={(event) => ubahFilterPeran(event.target.value as RoleFilter)}
              >
                <option value="all">All roles</option>
                <option value="ADMIN">Administrator</option>
                <option value="EDITOR">Editor</option>
              </SelectControl>
            </label>
            <p className={s.resultCount} aria-live="polite">
              {isLoading ? "Memuat akunâ€¦" : `${ANGKA.format(hasilFilter.length)} akun`}
            </p>
          </div>

          {isLoading && (
            <div className={s.state} role="status" aria-live="polite">
              <span className={s.loadingMark} aria-hidden="true" />
              <p>Loading accounts...</p>
            </div>
          )}

          {isError && (
            <div className={s.state} role="alert">
              <p>{getApiErrorMessage(error)}</p>
              <button type="button" className={s.retryButton} onClick={() => void refetch()}>
                <RotateCcw size={14} aria-hidden="true" />
                Retry
              </button>
            </div>
          )}

          {!isLoading && !isError && daftarPengguna.length === 0 && (
            <div className={s.emptyState}>
              <h2>No accounts yet</h2>
              <p>Buat akun untuk memberi akses CMS kepada admin atau editor.</p>
              <button type="button" className={s.emptyButton} onClick={() => setDialog({ type: "create" })}>
                <Plus size={16} aria-hidden="true" />
                Add first account
              </button>
            </div>
          )}

          {!isLoading && !isError && daftarPengguna.length > 0 && hasilFilter.length === 0 && (
            <div className={s.filteredEmpty}>
              <p>Tidak ada akun yang cocok dengan pencarian dan filter ini.</p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  ubahFilterPeran("all");
                  ubahFilterStatus("all");
                }}
              >
                Clear filters
              </button>
            </div>
          )}

          {!isLoading && !isError && hasilFilter.length > 0 && (
            <>
              <div className={s.tableScroller}>
                <table className={s.table}>
                  <thead>
                    <tr>
                      <th scope="col" className={s.identityHeading}>User</th>
                      <th scope="col">Role</th>
                      <th scope="col">Status</th>
                      <th scope="col" className={s.numericHeading}>Articles</th>
                      <th scope="col">Last login</th>
                      <th scope="col" className={s.createdHeading}>Joined</th>
                      <th scope="col"><span className={s.visuallyHidden}>Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {penggunaTerlihat.map((akun) => {
                      const avatarStyle = {
                        "--avatar-hue": `${[210, 165, 28, 195, 8, 140][Array.from(akun.id).reduce((total, huruf) => total + huruf.charCodeAt(0), 0) % 6]}deg`,
                      } as CSSProperties;
                      const actionMenuId = `account-actions-${akun.id}`;
                      const actionsOpen = accountMenu?.userId === akun.id;

                      return (
                          <tr key={akun.id}>
                            <td className={s.identityCell}>
                              <div className={s.identity}>
                                <span className={s.avatar} style={avatarStyle} aria-hidden="true">
                                  {inisial(akun.name)}
                                </span>
                                <span className={s.identityCopy}>
                                  <strong>{akun.name}</strong>
                                  <span className={s.username}>@{akun.username}</span>
                                  <span className={s.email}>{akun.email}</span>
                                  <span className={s.mobileMeta}>
                                    <span className={s.roleTag}>{namaPeran(akun.role)}</span>
                                    <span className={`${s.statusTag} ${akun.isActive ? s.active : s.inactive}`}>
                                      <span aria-hidden="true" />{akun.isActive ? "Active" : "Inactive"}
                                    </span>
                                    <span>{ANGKA.format(akun._count.posts)} articles</span>
                                    <span>Last login {terakhirMasuk(akun.lastLoginAt).toLocaleLowerCase("id-ID")}</span>
                                    <span>Joined {tanggal(akun.createdAt)}</span>
                                  </span>
                                </span>
                              </div>
                            </td>
                            <td className={s.roleCell}>
                              <span className={s.roleTag}>{namaPeran(akun.role)}</span>
                            </td>
                            <td className={s.statusCell}>
                              <span className={`${s.statusTag} ${akun.isActive ? s.active : s.inactive}`}>
                                <span aria-hidden="true" />{akun.isActive ? "Active" : "Inactive"}
                              </span>
                            </td>
                            <td className={`${s.articleCell} ${s.numeric}`}>{ANGKA.format(akun._count.posts)}</td>
                            <td className={s.lastLoginCell}>{terakhirMasuk(akun.lastLoginAt)}</td>
                            <td className={`${s.createdCell} ${s.createdHeading}`}>{tanggal(akun.createdAt)}</td>
                            <td className={s.actionsCell}>
                              <button
                                type="button"
                                className={`${s.actionToggle} ${actionsOpen ? s.actionToggleOpen : ""}`}
                                ref={(node) => {
                                  if (node) actionTriggerRefs.current.set(akun.id, node);
                                  else actionTriggerRefs.current.delete(akun.id);
                                }}
                                aria-expanded={actionsOpen}
                                aria-haspopup="menu"
                                aria-controls={actionMenuId}
                                aria-label={`Manage account ${akun.name}`}
                                onClick={() => toggleAccountMenu(akun.id)}
                              >
                                <span>Manage</span>
                                <ChevronDown size={15} aria-hidden="true" />
                              </button>
                            </td>
                          </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <footer className={s.listFooter}>
                <span>
                  Showing {ANGKA.format(penggunaTerlihat.length)} of {ANGKA.format(hasilFilter.length)} accounts
                </span>
                {hasilFilter.length > penggunaTerlihat.length && (
                  <button type="button" onClick={() => setVisibleLimit((limit) => limit + 40)}>
                    Load 40 more accounts
                  </button>
                )}
              </footer>
            </>
          )}
        </section>
      </div>

      {accountMenu && accountMenuUser && typeof document !== "undefined" && createPortal(
        <div
          ref={actionMenuRef}
          id={`account-actions-${accountMenuUser.id}`}
          className={s.accountMenu}
          role="menu"
          aria-label={`Manage account ${accountMenuUser.name}`}
          style={{ "--menu-top": `${accountMenu.top}px`, "--menu-left": `${accountMenu.left}px` } as CSSProperties}
          onKeyDown={handleAccountMenuKeyDown}
        >
          <div className={s.menuIdentity} role="presentation">
            <strong>{accountMenuUser.name}</strong>
            <span>@{accountMenuUser.username}</span>
            <span>{accountMenuUser.email}</span>
          </div>
          <div className={s.menuItems} role="group" aria-label="Account actions">
            <button type="button" role="menuitem" onClick={() => {
              setAccountMenu(null);
              setDialog({ type: "edit", user: accountMenuUser, canChangeRole: accountMenuCanChangeRole });
            }}>
              <Pencil size={16} aria-hidden="true" />
              Edit account
            </button>
            <button type="button" role="menuitem" onClick={() => {
              setAccountMenu(null);
              setDialog({ type: "reset", user: accountMenuUser });
            }}>
              <KeyRound size={16} aria-hidden="true" />
              Reset password
            </button>
            <span className={s.menuDivider} role="separator" />
            {accountMenuUser.isActive ? (
              <button
                type="button"
                role="menuitem"
                disabled={Boolean(accountMenuBlockedReason)}
                aria-describedby={accountMenuBlockedReason ? "account-menu-note" : undefined}
                className={s.menuDanger}
                onClick={() => {
                  setAccountMenu(null);
                  void ubahStatus(accountMenuUser, false);
                }}
              >
                <UserRoundX size={16} aria-hidden="true" />
                Deactivate account
              </button>
            ) : (
              <button type="button" role="menuitem" onClick={() => {
                setAccountMenu(null);
                void ubahStatus(accountMenuUser, true);
              }}>
                <UserRoundPlus size={16} aria-hidden="true" />
                Reactivate account
              </button>
            )}
            {accountMenuBlockedReason && accountMenuUser.isActive && (
              <p id="account-menu-note" className={s.menuNote} role="note">{accountMenuBlockedReason}</p>
            )}
          </div>
        </div>,
        document.body,
      )}

      {dialog && (
        <AccountDialog
          key={dialog.type === "create" ? "create-baru" : `${dialog.type}-${dialog.user.id}`}
          mode={dialog}
          pending={sedangMenyimpan}
          onClose={() => setDialog(null)}
          onSubmit={simpanDialog}
        />
      )}
    </main>
  );
}
