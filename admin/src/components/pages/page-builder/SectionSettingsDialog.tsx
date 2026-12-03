import { SelectControl } from "@/components/ui/SelectControl";
import { Image as ImageIcon, Trash2 } from "lucide-react";
import { MediaDialog } from "@/components/media/FeaturedImagePicker";
import { getSectionThemeMode } from "@/features/pages/page-layout";
import type {
  PageBlockProps,
  PageBuilderBlock,
  PageBuilderSection,
  PageLayoutMode,
} from "@/features/pages/page-layout";
import { BorderRadiusControl, mediaProp, stringProp } from "./block-utils";
import { DialogShell } from "./DialogShell";
import { FormInspector } from "./form-inspector";
import { sectionContentRows } from "./block-model";

type SectionSettingsDialogProps = {
  settingsSection: PageBuilderSection;
  settingsBlock: PageBuilderBlock | undefined;
  settingsTitle: string;
  layoutMode: PageLayoutMode;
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
      <div className="page-builder-settings-content">
        <div className="page-builder-settings-fields">
            {settingsBlock ? (
              <>
                {isFormBlock ? (
                  <FormInspector
                    props={settingsBlock.props}
                    onPropsChange={updateSelectedProps}
                  />
                ) : (
                  <>
                    <p className="page-builder-settings-note">
                      Ubah teks langsung pada kanvas. Pengaturan khusus blok
                      tersedia di bawah.
                    </p>
                    <details className="page-builder-inspector-disclosure">
                      <summary>Radius sudut</summary>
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
                      <SelectControl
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
                      </SelectControl>
                    </label>
                    <label>
                      Text Align
                      <SelectControl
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
                      </SelectControl>
                    </label>
                    <label>
                      Vertical Align
                      <SelectControl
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
                      </SelectControl>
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
                {settingsBlock.component === "line" && (
                  <label>
                    Gaya garis
                    <SelectControl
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
                    </SelectControl>
                  </label>
                )}
                {settingsBlock.component === "shape" && (
                  <>
                    <label>
                      Bentuk
                      <SelectControl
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
                      </SelectControl>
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
                  <SelectControl
                    value={getSectionThemeMode(settingsSection)}
                    onChange={(event) =>
                      setSectionStyle({
                        themeMode: event.target.value as "auto" | "manual",
                      })
                    }
                  >
                    <option value="auto">Ikuti tema website</option>
                    <option value="manual">Warna tetap</option>
                  </SelectControl>
                  <small className="page-builder-settings-note">
                    Mode otomatis mengikuti tema terang atau gelap pengunjung.
                    Pilih warna tetap untuk mengatur latar dan warna teks section.
                  </small>
                </label>
                {getSectionThemeMode(settingsSection) === "manual" && (
                  <>
                    <label className="page-builder-color-control">
                      <span>Warna latar section</span>
                      <input
                        type="color"
                        value={settingsSection.backgroundColor ?? "#ffffff"}
                        onChange={(event) =>
                          setSectionStyle({
                            themeMode: "manual",
                            backgroundColor: event.target.value,
                          })
                        }
                      />
                      <code>{settingsSection.backgroundColor ?? "#ffffff"}</code>
                    </label>
                    <label className="page-builder-color-control">
                      <span>Warna teks section</span>
                      <input
                        type="color"
                        value={settingsSection.color ?? "#263238"}
                        onChange={(event) =>
                          setSectionStyle({
                            themeMode: "manual",
                            color: event.target.value,
                          })
                        }
                      />
                      <code>{settingsSection.color ?? "#263238"}</code>
                    </label>
                  </>
                )}
                <p className="page-builder-settings-note">
                  Konten dapat memperpanjang section melewati jumlah baris
                  minimum.
                </p>
                {layoutMode === "mobile" && (
                  <>
                    <label>
                      Jumlah baris minimum · Mobile
                      <input
                        type="number"
                        min={1}
                        max={200}
                        value={Math.max(
                          settingsSection.mobileMinRows,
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
              </>
            )}
        </div>
      </div>

      {settingsBlock && (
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
