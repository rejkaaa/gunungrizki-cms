import { Image as ImageIcon, Plus, Trash2, X } from "lucide-react";
import { MediaDialog } from "@/components/media/FeaturedImagePicker";
import type {
  PageBlockProps,
  PageBuilderBlock,
  PageBuilderSection,
  PageLayoutMode,
} from "@/features/pages/page-layout";
import { BorderRadiusControl, mediaProp, stringProp } from "./block-utils";
import { DialogShell } from "./DialogShell";
import { sectionContentRows } from "./block-model";

export type SettingsTab = "design" | "background" | "color";

type SectionSettingsDialogProps = {
  settingsSection: PageBuilderSection;
  settingsBlock: PageBuilderBlock | undefined;
  settingsTitle: string;
  layoutMode: PageLayoutMode;
  settingsTab: SettingsTab;
  setSettingsTab: (tab: SettingsTab) => void;
  updateSelectedProps: (partial: PageBlockProps) => void;
  changeSectionRows: (sectionId: string, rows: number) => void;
  setSectionStyle: (patch: Partial<PageBuilderSection>) => void;
  removeBlock: (sectionId: string, blockId: string) => void;
  settingsTargetSectionId: string;
  galleryOpen: boolean;
  setGalleryOpen: (open: boolean) => void;
  onClose: () => void;
  onPlacementChange?: (placement: { x: number; y: number; w: number; h: number }) => void;
};

export function SectionSettingsDialog({
  settingsSection,
  settingsBlock,
  settingsTitle,
  layoutMode,
  settingsTab,
  setSettingsTab,
  updateSelectedProps,
  changeSectionRows,
  setSectionStyle,
  removeBlock,
  settingsTargetSectionId,
  galleryOpen,
  setGalleryOpen,
  onClose,
  onPlacementChange,
}: SectionSettingsDialogProps) {
  const isFormBlock = settingsBlock?.component === "form";

  return (
    <DialogShell title={settingsTitle} onClose={onClose} mode="inspector" block={settingsBlock} layoutMode={layoutMode} onPlacementChange={onPlacementChange} closable={Boolean(settingsBlock)}>
      {!isFormBlock && (
        <div
          className="page-builder-settings-tabs"
          role="tablist"
          aria-label="Pengaturan section dan blok"
        >
          {(
            [
              ["design", "Design"],
              ["background", "Background"],
              ["color", "Color"],
            ] as [SettingsTab, string][]
          ).map(([tab, label]) => (
            <button
              type="button"
              role="tab"
              aria-selected={settingsTab === tab}
              key={tab}
              onClick={() => setSettingsTab(tab)}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <div className="page-builder-settings-content">
        {(settingsTab === "design" || isFormBlock) && (
          <div className="page-builder-settings-fields">
            {settingsBlock ? (
              <>
                {isFormBlock ? (
                  <div className="page-builder-form-settings-intro">
                    <strong>Pengaturan formulir</strong>
                    <p>
                      Atur tujuan pengiriman, tombol, dan kolom yang diisi
                      pengunjung.
                    </p>
                  </div>
                ) : (
                  <>
                    <p className="page-builder-settings-note">
                      Ubah teks langsung pada kanvas. Pengaturan khusus blok
                      tersedia di bawah.
                    </p>
                    <details className="page-builder-inspector-disclosure">
                      <summary>Corner radius</summary>
                      <BorderRadiusControl
                        props={settingsBlock.props}
                        onChange={updateSelectedProps}
                      />
                    </details>
                  </>
                )}
                {settingsBlock.component === "heading" && (
                  <>
                    <label>
                      Tingkat judul
                      <select
                        value={Number(settingsBlock.props.level ?? 2)}
                        onChange={(event) =>
                          updateSelectedProps({
                            level: Number(event.target.value),
                          })
                        }
                      >
                        {[1, 2, 3, 4].map((level) => (
                          <option key={level} value={level}>
                            H{level}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Text Align
                      <select
                        value={stringProp(
                          settingsBlock.props,
                          "align",
                          "left",
                        )}
                        onChange={(event) =>
                          updateSelectedProps({
                            align: event.target.value,
                          })
                        }
                      >
                        <option value="left">Left</option>
                        <option value="center">Center</option>
                        <option value="right">Right</option>
                      </select>
                    </label>
                    <label>
                      Vertical Align
                      <select
                        value={stringProp(
                          settingsBlock.props,
                          "verticalAlign",
                          "top",
                        )}
                        onChange={(event) =>
                          updateSelectedProps({
                            verticalAlign: event.target.value,
                          })
                        }
                      >
                        <option value="top">Top</option>
                        <option value="middle">Middle</option>
                        <option value="bottom">Bottom</option>
                      </select>
                    </label>
                  </>
                )}
                {settingsBlock.component === "split" && (
                  <>
                    <button
                      type="button"
                      className="page-builder-media-button"
                      onClick={() => setGalleryOpen(true)}
                    >
                      <ImageIcon size={16} />
                      {mediaProp(settingsBlock.props)
                        ? "Ganti gambar dari kanvas"
                        : "Pilih gambar"}
                    </button>
                    <label>
                      Teks alternatif
                      <input
                        value={stringProp(
                          settingsBlock.props,
                          "alt",
                          mediaProp(settingsBlock.props)?.alt ?? "",
                        )}
                        onChange={(event) =>
                          updateSelectedProps({ alt: event.target.value })
                        }
                      />
                    </label>
                  </>
                )}
                {settingsBlock.component === "cta" && (
                  <label>
                    URL Button
                    <input
                      type="text"
                      value={stringProp(settingsBlock.props, "href")}
                      onChange={(event) =>
                        updateSelectedProps({ href: event.target.value })
                      }
                      placeholder="https:// atau /alamat"
                    />
                  </label>
                )}
                {settingsBlock.component === "video" && (
                  <label>
                    URL video
                    <input
                      type="text"
                      value={stringProp(settingsBlock.props, "url")}
                      onChange={(event) =>
                        updateSelectedProps({ url: event.target.value })
                      }
                      placeholder="YouTube, Vimeo, MP4, atau WebM"
                    />
                  </label>
                )}
                {settingsBlock.component === "form" && (
                  <>
                    <label>
                      Alamat tujuan pengiriman
                      <input
                        type="url"
                        value={stringProp(
                          settingsBlock.props,
                          "actionUrl",
                        )}
                        onChange={(event) =>
                          updateSelectedProps({
                            actionUrl: event.target.value,
                          })
                        }
                        placeholder="https://layanan-form-anda/..."
                      />
                      <small>
                        Formulir dikirim dengan metode POST ke alamat ini.
                      </small>
                    </label>
                    <label>
                      Teks tombol kirim
                      <input
                        value={stringProp(
                          settingsBlock.props,
                          "submitLabel",
                          "Kirim",
                        )}
                        onChange={(event) =>
                          updateSelectedProps({
                            submitLabel: event.target.value,
                          })
                        }
                      />
                    </label>
                    <div className="page-builder-form-fields-editor">
                      <div className="page-builder-form-editor-title">
                        <span>Kolom formulir</span>
                        <button
                          type="button"
                          onClick={() => {
                            const fields = Array.isArray(
                              settingsBlock.props.fields,
                            )
                              ? settingsBlock.props.fields
                              : [];
                            const nextIndex = fields.length + 1;
                            updateSelectedProps({
                              fields: [
                                ...fields,
                                {
                                  name: `kolom_${nextIndex}`,
                                  label: `Kolom ${nextIndex}`,
                                  type: "text",
                                  required: false,
                                },
                              ],
                            });
                          }}
                        >
                          <Plus size={14} /> Tambah kolom
                        </button>
                      </div>
                      {(Array.isArray(settingsBlock.props.fields)
                        ? settingsBlock.props.fields
                        : []
                      ).map((field, index) => {
                        const item = field as Record<string, unknown>;
                        const fields = settingsBlock.props
                          .fields as Record<string, unknown>[];
                        const updateField = (
                          patch: Record<string, unknown>,
                        ) => {
                          updateSelectedProps({
                            fields: fields.map((entry, i) =>
                              i === index
                                ? { ...entry, ...patch }
                                : entry,
                            ),
                          });
                        };
                        return (
                          <div
                            className="page-builder-form-field-row"
                            key={String(item.name ?? index)}
                          >
                            <input
                              aria-label={`Label kolom ${index + 1}`}
                              value={String(item.label ?? "")}
                              onChange={(event) =>
                                updateField({ label: event.target.value })
                              }
                            />
                            <select
                              aria-label={`Jenis kolom ${index + 1}`}
                              value={String(item.type ?? "text")}
                              onChange={(event) =>
                                updateField({ type: event.target.value })
                              }
                            >
                              <option value="text">Teks</option>
                              <option value="email">Email</option>
                              <option value="tel">Telepon</option>
                              <option value="textarea">
                                Pesan panjang
                              </option>
                            </select>
                            <label className="page-builder-required-toggle">
                              <input
                                type="checkbox"
                                checked={item.required === true}
                                onChange={(event) =>
                                  updateField({
                                    required: event.target.checked,
                                  })
                                }
                              />
                              Wajib
                            </label>
                            <button
                              type="button"
                              aria-label={`Hapus kolom ${index + 1}`}
                              onClick={() =>
                                updateSelectedProps({
                                  fields: fields.filter(
                                    (_, i) => i !== index,
                                  ),
                                })
                              }
                            >
                              <X size={14} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
                {settingsBlock.component === "line" && (
                  <label>
                    Gaya garis
                    <select
                      value={stringProp(
                        settingsBlock.props,
                        "style",
                        "solid",
                      )}
                      onChange={(event) =>
                        updateSelectedProps({ style: event.target.value })
                      }
                    >
                      <option value="solid">Solid</option>
                      <option value="dashed">Putus-putus</option>
                    </select>
                  </label>
                )}
                {settingsBlock.component === "shape" && (
                  <>
                    <label>
                      Bentuk
                      <select
                        value={stringProp(
                          settingsBlock.props,
                          "shape",
                          "rectangle",
                        )}
                        onChange={(event) =>
                          updateSelectedProps({
                            shape: event.target.value,
                          })
                        }
                      >
                        <option value="rectangle">Persegi</option>
                        <option value="circle">Lingkaran</option>
                        <option value="pill">Kapsul</option>
                      </select>
                    </label>
                    <label>
                      Warna bentuk
                      <input
                        type="color"
                        value={stringProp(
                          settingsBlock.props,
                          "fill",
                          "#dce4e8",
                        )}
                        onChange={(event) =>
                          updateSelectedProps({
                            fill: event.target.value,
                          })
                        }
                      />
                    </label>
                  </>
                )}
                {settingsBlock.component === "gallery" && (
                  <button
                    type="button"
                    className="page-builder-media-button"
                    onClick={() => setGalleryOpen(true)}
                  >
                    <ImageIcon size={16} /> Pilih gambar galeri
                  </button>
                )}
              </>
            ) : (
              <>
                <label>
                  Mode warna section
                  <select
                    value={settingsSection.themeMode ?? "auto"}
                    onChange={(event) =>
                      setSectionStyle({
                        themeMode: event.target.value as "auto" | "manual",
                      })
                    }
                  >
                    <option value="auto">Ikuti tema website</option>
                    <option value="manual">Warna tetap</option>
                  </select>
                  <small className="page-builder-settings-note">
                    Mode otomatis mengikuti tema terang atau gelap pengunjung.
                    Warna tetap memakai pilihan di tab Background dan Color.
                  </small>
                </label>
                <p className="page-builder-settings-note">
                  Layout {layoutMode === "mobile" ? "mobile" : "desktop"}{" "}
                  memiliki jumlah baris minimum sendiri. Konten dapat
                  memperpanjang section.
                </p>
                <label>
                  Row Count ·{" "}
                  {layoutMode === "mobile" ? "Mobile" : "Desktop"}
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={Math.max(
                      layoutMode === "mobile"
                        ? settingsSection.mobileMinRows
                        : settingsSection.minRows,
                      sectionContentRows(settingsSection, layoutMode),
                    )}
                    onChange={(event) =>
                      changeSectionRows(
                        settingsSection.id,
                        Number(event.target.value) || 1,
                      )
                    }
                  />
                </label>
              </>
            )}
            {!isFormBlock && (
              <label>
                Padding section
                <select
                  value={settingsSection.padding ?? 13}
                  onChange={(event) =>
                    setSectionStyle({
                      padding: Number(event.target.value) as 13 | 26 | 39,
                    })
                  }
                >
                  <option value={13}>13 px, 1 gap</option>
                  <option value={26}>26 px, 2 gap</option>
                  <option value={39}>39 px, 3 gap</option>
                </select>
              </label>
            )}
          </div>
        )}
        {!isFormBlock && settingsTab === "background" && (
          <div className="page-builder-settings-fields">
            {settingsSection.themeMode === "auto" && (
              <p className="page-builder-settings-note">
                Section sedang mengikuti tema website. Pilih “Warna tetap” di
                tab Design untuk mengatur warna sendiri.
              </p>
            )}
            <label className="page-builder-color-control">
              <span>Warna latar section</span>
              <input
                type="color"
                value={settingsSection.backgroundColor ?? "#ffffff"}
                disabled={settingsSection.themeMode === "auto"}
                onChange={(event) =>
                  setSectionStyle({
                    themeMode: "manual",
                    backgroundColor: event.target.value,
                  })
                }
              />
              <code>{settingsSection.backgroundColor ?? "#ffffff"}</code>
            </label>
          </div>
        )}
        {!isFormBlock && settingsTab === "color" && (
          <div className="page-builder-settings-fields">
            {settingsSection.themeMode === "auto" && (
              <p className="page-builder-settings-note">
                Section sedang mengikuti tema website. Pilih “Warna tetap” di
                tab Design untuk mengatur warna sendiri.
              </p>
            )}
            <label className="page-builder-color-control">
              <span>Warna teks section</span>
              <input
                type="color"
                value={settingsSection.color ?? "#263238"}
                disabled={settingsSection.themeMode === "auto"}
                onChange={(event) =>
                  setSectionStyle({
                    themeMode: "manual",
                    color: event.target.value,
                  })
                }
              />
              <code>{settingsSection.color ?? "#263238"}</code>
            </label>
          </div>
        )}
      </div>

      {settingsTab === "design" && settingsBlock && (
        <footer className="page-builder-dialog-footer">
          <button
            type="button"
            className="page-builder-delete-button"
            onClick={() =>
              removeBlock(settingsTargetSectionId, settingsBlock.id)
            }
          >
            <Trash2 size={14} /> Hapus blok
          </button>
        </footer>
      )}
      {galleryOpen && settingsBlock && (
        <MediaDialog
          multi={settingsBlock.component === "gallery"}
          onClose={() => setGalleryOpen(false)}
          onSelect={(media) => {
            updateSelectedProps({
              mediaId: media.id,
              media,
              alt: media.alt ?? "",
            });
            setGalleryOpen(false);
          }}
          onSelectMulti={(items) => {
            updateSelectedProps({
              mediaIds: items.map((media) => media.id),
              mediaItems: items,
            });
            setGalleryOpen(false);
          }}
        />
      )}
    </DialogShell>
  );
}
