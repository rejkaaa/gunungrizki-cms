import { SelectControl } from "@/components/ui/SelectControl";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import {
  useSaveStaticMenuLink,
  type HeaderMenuPosition,
  type PageSummary,
  type StaticMenuLinkCatalogItem,
  type StaticMenuLinkKey,
} from "@/features/pages/usePages";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "sonner";

type Props = {
  groups: PageSummary[];
  catalog: StaticMenuLinkCatalogItem[];
  assignedKeys: Set<StaticMenuLinkKey>;
  initialGroupId: string | null;
  initialHeaderPosition?: HeaderMenuPosition | null;
  initialOrder: number;
  link?: StaticMenuLinkCatalogItem;
  onClose: () => void;
};

const HEADER_POSITIONS: { value: HeaderMenuPosition; label: string }[] = [
  { value: "BEFORE_PROFILE", label: "Sebelum Profil" },
  { value: "AFTER_PROFILE", label: "Setelah Profil" },
  { value: "AFTER_PRODUCTS", label: "Setelah Produk" },
  { value: "AFTER_ARTICLES", label: "Setelah Artikel" },
  { value: "AFTER_REPORTS", label: "Setelah Laporan" },
];

export function StaticMenuLinkDialog({
  groups,
  catalog,
  assignedKeys,
  initialGroupId,
  initialHeaderPosition = null,
  initialOrder,
  link,
  onClose,
}: Props) {
  const saveLink = useSaveStaticMenuLink();
  const availableLinks = useMemo(
    () =>
      catalog.filter(
        (item) => item.key === link?.key || !assignedKeys.has(item.key),
      ),
    [assignedKeys, catalog, link?.key],
  );
  const initialDestination = initialGroupId
    ? `group:${initialGroupId}`
    : initialHeaderPosition
      ? `position:${initialHeaderPosition}`
      : "products";
  const [destination, setDestination] = useState(initialDestination);
  const [selectedKey, setSelectedKey] = useState<StaticMenuLinkKey>(
    link?.key ?? availableLinks[0]?.key ?? "ARTIKEL",
  );
  const key =
    link?.key ??
    (availableLinks.some((item) => item.key === selectedKey)
      ? selectedKey
      : (availableLinks[0]?.key ?? selectedKey));
  const selectedLink = catalog.find((item) => item.key === key);
  const [label, setLabel] = useState(link?.customLabel ?? "");
  const [order, setOrder] = useState(link?.order ?? initialOrder);

  function nextOrderFor(destinationValue: string, selectedKeyValue = key) {
    if (destinationValue.startsWith("group:")) {
      const groupId = destinationValue.slice("group:".length);
      const group = groups.find((item) => item.id === groupId);
      const orders = [
        ...(group?.children ?? []).map((child) => child.order),
        ...(group?.staticLinks ?? [])
          .filter((item) => item.key !== link?.key)
          .map((item) => item.order),
      ];
      return Math.max(0, ...orders) + 1;
    }
    if (destinationValue === "products") {
      const orders = catalog
        .filter(
          (item) =>
            item.originalLocation === "PRODUCTS" &&
            !item.groupId &&
            item.key !== link?.key &&
            item.key !== selectedKeyValue,
        )
        .map((item) => item.order);
      return Math.max(0, ...orders) + 1;
    }

    const headerPosition = destinationValue.slice(
      "position:".length,
    ) as HeaderMenuPosition;
    const groupOrders = groups
      .filter((group) => group.headerPosition === headerPosition)
      .map((group) => group.order);
    const linkOrders = catalog
      .filter(
        (item) =>
          !item.groupId &&
          item.headerPosition === headerPosition &&
          item.key !== link?.key &&
          item.key !== selectedKeyValue,
      )
      .map((item) => item.order);
    return Math.max(0, ...groupOrders, ...linkOrders) + 1;
  }

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!key) return;
    const groupId = destination.startsWith("group:")
      ? destination.slice("group:".length)
      : null;
    const headerPosition = destination.startsWith("position:")
      ? (destination.slice("position:".length) as HeaderMenuPosition)
      : null;
    try {
      await saveLink.mutateAsync({
        groupId,
        headerPosition,
        key,
        label,
        order,
      });
      toast.success(
        link ? "Link navigasi diperbarui" : "Link statis ditambahkan",
      );
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <div
      className="page-builder-dialog-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="static-link-dialog-title"
        className="page-builder-dialog max-w-xl"
      >
        <header className="page-builder-dialog-header">
          <h2 id="static-link-dialog-title">
            {link ? "Edit static link" : "Add static link"}
          </h2>
          <button type="button" aria-label="Close" onClick={onClose}>
            <X size={18} />
          </button>
        </header>
        <form onSubmit={(event) => void handleSave(event)}>
          <div className="page-builder-settings-content page-form-metadata-fields">
            <label>
              Static link
              <SelectControl
                value={key}
                disabled={Boolean(link)}
                onChange={(event) => {
                  const nextKey = event.target.value as StaticMenuLinkKey;
                  setSelectedKey(nextKey);
                  setLabel("");
                  setOrder(nextOrderFor(destination, nextKey));
                }}
              >
                {availableLinks.map((item) => (
                  <option key={item.key} value={item.key}>
                    {item.defaultLabel} · {item.href}
                  </option>
                ))}
              </SelectControl>
              {selectedLink && <small>Fixed URL: {selectedLink.href}</small>}
            </label>
            <label>
              Show in
              <SelectControl
                menuZIndex={10030}
                value={destination}
                onChange={(event) => {
                  const nextDestination = event.target.value;
                  setDestination(nextDestination);
                  if (link && nextDestination === initialDestination) {
                    setOrder(link.order);
                    return;
                  }
                  setOrder(nextOrderFor(nextDestination));
                }}
                required
              >
                {selectedLink?.originalLocation === "PRODUCTS" && (
                  <option value="products">Products dropdown</option>
                )}
                {selectedLink?.originalLocation !== "PRODUCTS" && (
                  <optgroup label="Navbar position">
                    {HEADER_POSITIONS.map((position) => (
                      <option
                        key={position.value}
                        value={`position:${position.value}`}
                      >
                        {position.label}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="Menu group">
                  {groups.map((group) => (
                    <option key={group.id} value={`group:${group.id}`}>
                      {group.title}
                    </option>
                  ))}
                </optgroup>
              </SelectControl>
              <small>
                Link dapat ditampilkan di posisi navbar atau dimasukkan ke grup
                menu.
              </small>
            </label>
            <label>
              Header label
              <input
                value={label}
                onChange={(event) => setLabel(event.target.value)}
                maxLength={100}
                placeholder={selectedLink?.defaultLabel}
              />
              <small>Kosongkan untuk memakai label asli.</small>
            </label>
            <label>
              Display order
              <input
                type="number"
                min={1}
                value={order}
                onChange={(event) => setOrder(Number(event.target.value))}
              />
              <small>
                Angka kecil tampil lebih dahulu. Gunakan nomor berbeda dari item
                lain di posisi yang sama.
              </small>
            </label>
          </div>
          <footer className="page-builder-dialog-footer flex justify-end gap-2">
            <button
              type="button"
              className="page-form-settings-button"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="page-form-publish"
              disabled={
                saveLink.isPending ||
                !availableLinks.some((item) => item.key === key)
              }
            >
              {saveLink.isPending ? "Saving..." : "Save link"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
