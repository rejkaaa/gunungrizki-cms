import { useState } from "react";
import {
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
  ArrowDown,
  ArrowUp,
  Copy,
  FileText,
  Grip,
  Image as ImageIcon,
  Pencil,
  Pin,
  Settings2,
  TextCursorInput,
  Trash2,
  Video,
} from "lucide-react";
import { mediaUrl } from "@/features/media/useMedia";
import { pagePdfAssetUrl } from "@/features/pages/usePageAssets";
import { OfficeLocator } from "@public/components/page-layout/blocks/office-locator/OfficeLocator";
import { normalizeOfficeLocations } from "@public/components/page-layout/blocks/office-locator/office-locations";
import { ArticleFeedCanvasPreview } from "./ArticleFeedCanvasPreview";
import { CompanyHistoryPreview } from "./CompanyHistoryPreview";
import { VisionMissionPreview } from "./VisionMissionPreview";
import {
  plainText,
  type PageBlockProps,
  type PageBuilderBlock,
  type SectionThemeMode,
} from "@/features/pages/page-layout";
import {
  TOOL_BY_TYPE, blockBorderRadius, boundedNumberProp, hasRoundedCorners,
  headingLevelProp, imageAspectRatioStyle, imageEffectFilter, imageShapeClipPath,
  mediaItemsProp, mediaProp, stringProp, textDesignStyle,
  optionalNumberProp,
} from "./block-utils";
import { EditableHtml, InlineTextEditor } from "./text-editor";

function FormPreview({ props }: { props: PageBlockProps }) {
  const fields = Array.isArray(props.fields) ? props.fields : [];
  return (
    <div className="page-builder-form-preview" aria-hidden="true">
      {fields.slice(0, 3).map((field, index) => {
        const item = field as Record<string, unknown>;
        return (
          <div
            key={String(item.name ?? index)}
            className="page-builder-form-field"
          >
            <span>{String(item.label ?? "Kolom formulir")}</span>
            <div />
          </div>
        );
      })}
      {!fields.length && <span>Form: configure fields in settings.</span>}
    </div>
  );
}

export function EditorBlock({
  block,
  sectionColor,
  sectionThemeMode,
  sectionBackground,
  onSelect,
  onChange,
  onTextGridMeasure,
  onLayerChange,
  onSettings,
  onWrite,
  onDelete,
  onDuplicate,
}: {
  block: PageBuilderBlock;
  sectionColor: string;
  sectionThemeMode: SectionThemeMode;
  sectionBackground: string;
  onSelect: () => void;
  onChange: (props: PageBlockProps) => void;
  onTextGridMeasure: (rows: number) => void;
  onLayerChange: (direction: -1 | 1) => void;
  onSettings: () => void;
  onWrite: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
}) {
  const { component, props } = block;
  const media = mediaProp(props);
  const shape = stringProp(props, "shape", "rectangle");
  const [textEditMode, setTextEditMode] = useState<"write" | null>(null);
  const [textFocusRequest, setTextFocusRequest] = useState(0);
  const [verticalAlignMenuOpen, setVerticalAlignMenuOpen] = useState(false);
  const verticalAlign = stringProp(props, "verticalAlign", "top");
  const textTypography = {
    fontSize: optionalNumberProp(props, "fontSize", 8, 200),
    lineHeight: optionalNumberProp(props, "lineHeight", 80, 250),
    letterSpacing: optionalNumberProp(props, "letterSpacing", -10, 50),
    fontFamily: stringProp(props, "fontFamily", "") || null,
  };
  const VerticalAlignIcon =
    verticalAlign === "middle"
      ? AlignVerticalJustifyCenter
      : verticalAlign === "bottom"
        ? AlignVerticalJustifyEnd
        : AlignVerticalJustifyStart;
  const pinned = component === "text" && props.pinned === true;

  const focusText = () => {
    setTextEditMode("write");
    setTextFocusRequest((request) => request + 1);
  };

  return (
    <div
      className={`page-builder-block group relative h-full w-full ${component === "text" && textEditMode === "write" ? "is-text-editing" : ""}`}
      style={{ color: sectionColor }}
      role="group"
      aria-label={`Layer ${TOOL_BY_TYPE[component].label}`}
      tabIndex={0}
      onClick={onSelect}
      onFocus={onSelect}
      onKeyDown={(event) => {
        if (
          event.target === event.currentTarget &&
          (event.key === "Enter" || event.key === " ")
        ) {
          onSelect();
        }
      }}
    >
      <span className="page-builder-content-label" aria-hidden="true">
        {TOOL_BY_TYPE[component].label.replace(/ lama$/i, "")}
      </span>
      <div
        className={`page-builder-block-tools ${component === "text" ? "is-text-toolbar" : ""}`}
        aria-label={`Layer ${TOOL_BY_TYPE[component].label}`}
      >
        {component === "text" ? (
          <>
            <button
              type="button"
              aria-label="Write"
              title="Write"
              aria-pressed={textEditMode === "write"}
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => {
                event.stopPropagation();
                onWrite();
                focusText();
              }}
            >
              <TextCursorInput size={16} />
            </button>
            <button
              type="button"
              aria-label="Edit text design"
              title="Edit text design"
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => {
                event.stopPropagation();
                setTextEditMode(null);
                onSettings();
              }}
            >
              <Pencil size={16} />
            </button>
            <div className="page-builder-vertical-align-control">
              <button
                type="button"
                aria-label={`Perataan vertikal: ${verticalAlign === "middle" ? "tengah" : verticalAlign === "bottom" ? "bawah" : "atas"}`}
                title={`Perataan vertikal: ${verticalAlign === "middle" ? "tengah" : verticalAlign === "bottom" ? "bawah" : "atas"}`}
                aria-expanded={verticalAlignMenuOpen}
                onMouseDown={(event) => event.preventDefault()}
                onClick={(event) => {
                  event.stopPropagation();
                  setVerticalAlignMenuOpen((open) => !open);
                }}
              >
                <VerticalAlignIcon size={16} />
              </button>
              {verticalAlignMenuOpen && (
                <div
                  className="page-builder-vertical-align-menu"
                  role="group"
                  aria-label="Perataan vertikal"
                >
                  {[
                    {
                      value: "top",
                      label: "Atas",
                      icon: AlignVerticalJustifyStart,
                    },
                    {
                      value: "middle",
                      label: "Tengah",
                      icon: AlignVerticalJustifyCenter,
                    },
                    {
                      value: "bottom",
                      label: "Bawah",
                      icon: AlignVerticalJustifyEnd,
                    },
                  ].map(({ value, label, icon: Icon }) => (
                    <button
                      type="button"
                      key={value}
                      aria-label={`Rata vertikal ${label.toLowerCase()}`}
                      aria-pressed={verticalAlign === value}
                      className={
                        verticalAlign === value ? "is-active" : undefined
                      }
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={(event) => {
                        event.stopPropagation();
                        onChange({
                          ...props,
                          verticalAlign: value,
                          ...(value === "top" ? { manualHeight: false } : {}),
                        });
                        setVerticalAlignMenuOpen(false);
                      }}
                    >
                      <Icon size={15} />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              type="button"
              aria-label={pinned ? "Unpin" : "Pin"}
              title={pinned ? "Unpin" : "Pin"}
              aria-pressed={pinned}
              className={pinned ? "is-active" : undefined}
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => {
                event.stopPropagation();
                onChange({ ...props, pinned: !pinned });
              }}
            >
              <Pin size={16} />
            </button>
            <button
              type="button"
              aria-label="Send to Top Layer"
              title="Send to Top Layer"
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => {
                event.stopPropagation();
                onLayerChange(1);
              }}
            >
              <ArrowUp size={15} />
            </button>
            <button
              type="button"
              aria-label="Send to Bottom Layer"
              title="Send to Bottom Layer"
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => {
                event.stopPropagation();
                onLayerChange(-1);
              }}
            >
              <ArrowDown size={15} />
            </button>
            <button
              type="button"
              aria-label="Duplicate Text"
              title="Duplicate Text"
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => {
                event.stopPropagation();
                onDuplicate();
              }}
            >
              <Copy size={16} />
            </button>
            <button
              type="button"
              aria-label="Delete Text"
              title="Delete Text"
              className="is-delete"
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => {
                event.stopPropagation();
                onDelete();
              }}
            >
              <Trash2 size={16} />
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="page-builder-drag-handle"
              aria-label={`Drag ${TOOL_BY_TYPE[component].label} pada grid`}
              title="Drag"
              onClick={(event) => event.stopPropagation()}
            >
              <Grip size={14} />
            </button>
            <button
              type="button"
              aria-label="Send to Top Layer"
              title="Send to Top Layer"
              onClick={(event) => {
                event.stopPropagation();
                onLayerChange(1);
              }}
            >
              <ArrowUp size={14} />
            </button>
            <button
              type="button"
              aria-label="Send to Bottom Layer"
              title="Send to Bottom Layer"
              onClick={(event) => {
                event.stopPropagation();
                onLayerChange(-1);
              }}
            >
              <ArrowDown size={14} />
            </button>
            <button
              type="button"
              aria-label={
                component === "image"
                  ? "Edit gambar"
                  : component === "button"
                    ? "Edit tombol"
                    : "Pengaturan blok"
              }
              title={
                component === "image"
                  ? "Edit gambar"
                  : component === "button"
                    ? "Edit tombol"
                    : "Pengaturan blok"
              }
              onClick={(event) => {
                event.stopPropagation();
                onSettings();
              }}
            >
              {component === "image" || component === "button" ? (
                <Pencil size={14} />
              ) : (
                <Settings2 size={14} />
              )}
            </button>
            <button
              type="button"
              aria-label="Delete Block"
              title="Delete Block"
              className="is-delete"
              onClick={(event) => {
                event.stopPropagation();
                onDelete();
              }}
            >
              <Trash2 size={14} />
            </button>
          </>
        )}
      </div>

      <div
        className={`page-builder-block-content page-builder-content-${component}${component === "image" && media ? " has-image" : ""}`}
        style={{
          borderRadius: blockBorderRadius(props),
          ...(component === "text" ? textDesignStyle(props) : {}),
        }}
        data-vertical-align={
          component === "text" || component === "heading"
            ? verticalAlign
            : undefined
        }
      >
        {component === "heading" && (
          <EditableHtml
            value={stringProp(props, "text")}
            placeholder="title..."
            className={[
              "page-builder-editable",
              "page-builder-heading",
              `page-builder-heading-level-${headingLevelProp(props)}`,
              "page-builder-heading-editor",
              `is-vertical-${verticalAlign}`,
            ].join(" ")}
            onCommit={(text) => onChange({ ...props, text: plainText(text) })}
          />
        )}
        {component === "text" && (
          <InlineTextEditor
            blockId={block.id}
            value={stringProp(props, "html")}
            align={stringProp(props, "align", "left")}
            verticalAlign={stringProp(props, "verticalAlign", "top")}
            size={stringProp(props, "size", "medium")}
            typography={textTypography}
            manualHeight={block.manualHeight}
            editMode={textEditMode}
            focusRequest={textFocusRequest}
            animation={stringProp(props, "animation", "none")}
            animationDuration={boundedNumberProp(
              props,
              "animationDuration",
              600,
              100,
              3000,
            )}
            onChange={(html) => onChange({ ...props, html })}
            onExitEditing={() => setTextEditMode(null)}
            onGridMeasure={onTextGridMeasure}
          />
        )}
        {component === "image" && (
          <>
            {media ? (
              <div
                className="page-builder-image-surface"
                style={{
                  animation:
                    ["fade", "rise", "zoom"].includes(
                      stringProp(props, "animation", "none"),
                    ) && stringProp(props, "animation", "none") !== "none"
                      ? `page-builder-image-${stringProp(props, "animation")} ${boundedNumberProp(props, "animationDuration", 600, 100, 3000)}ms cubic-bezier(0.2, 0.72, 0.2, 1) both`
                      : undefined,
                }}
                data-animation={stringProp(props, "animation", "none")}
              >
                <div className="page-builder-image-mask-holder">
                  <div
                    className="page-builder-image-mask"
                    style={{
                      ...(stringProp(props, "imageDisplayMode") === "shape" &&
                      stringProp(props, "imageShape", "rectangle") !==
                        "rectangle"
                        ? imageAspectRatioStyle(
                            stringProp(props, "imageAspectRatio", "1:1"),
                          )
                        : { width: "100%", height: "100%" }),
                      borderRadius: blockBorderRadius(props),
                      clipPath:
                        stringProp(props, "imageDisplayMode") === "shape"
                          ? imageShapeClipPath(
                              stringProp(props, "imageShape", "circle"),
                            )
                          : undefined,
                    }}
                  >
                    <img
                      src={mediaUrl(media, "large")}
                      alt={stringProp(props, "alt", media.alt ?? "")}
                      style={{
                        objectFit:
                          stringProp(props, "fit", "cover") === "contain"
                            ? "contain"
                            : "cover",
                        filter: imageEffectFilter(
                          stringProp(props, "imageEffect", "none"),
                        ),
                        opacity:
                          boundedNumberProp(props, "opacity", 100, 0, 100) /
                          100,
                        transform: `rotate(${boundedNumberProp(props, "rotation", 0, -180, 180)}deg) scale(${boundedNumberProp(props, "scale", 100, 25, 200) / 100})`,
                      }}
                    />
                    {props.overlay === true && (
                      <span
                        className="page-builder-image-overlay"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="page-builder-image-empty"
                onClick={onSettings}
              >
                <ImageIcon size={20} />
                <span>Select image</span>
              </button>
            )}
          </>
        )}
        {component === "split" && (
          <div className="page-builder-split-preview">
            {media ? (
              <img src={mediaUrl(media, "medium")} alt={media.alt ?? ""} />
            ) : (
              <ImageIcon size={20} />
            )}
            <EditableHtml
              value={stringProp(props, "html")}
              placeholder="edit text"
              className="page-builder-editable page-builder-text"
              onCommit={(html) => onChange({ ...props, html })}
            />
          </div>
        )}
        {(component === "button" || component === "cta") && (
          <div
            className="page-builder-button-preview"
            data-animation={
              component === "button"
                ? stringProp(props, "animation", "none")
                : undefined
            }
            style={
              component === "button"
                ? ({
                    "--button-animation-duration": `${boundedNumberProp(props, "animationDuration", 600, 100, 3000)}ms`,
                  } as React.CSSProperties)
                : undefined
            }
          >
            <span
              contentEditable
              suppressContentEditableWarning
              onBlur={(event) =>
                onChange({
                  ...props,
                  label: event.currentTarget.textContent ?? "",
                })
              }
              className={`page-builder-editable-button ${component === "button" ? `is-${stringProp(props, "buttonStyle", "primary")}` : "is-legacy"}`}
              data-layout={
                component === "button"
                  ? stringProp(props, "buttonLayout", "fill")
                  : undefined
              }
              style={
                component === "button"
                  ? {
                      borderRadius: blockBorderRadius(props),
                      fontSize: `${boundedNumberProp(props, "fontSize", 12, 8, 48)}px`,
                      width:
                        stringProp(props, "buttonLayout", "fill") === "fill"
                          ? "100%"
                          : undefined,
                      height:
                        stringProp(props, "buttonLayout", "fill") === "fill"
                          ? "100%"
                          : undefined,
                      opacity:
                        boundedNumberProp(props, "opacity", 100, 0, 100) / 100,
                      transform: `rotate(${boundedNumberProp(props, "rotation", 0, -180, 180)}deg) scale(${boundedNumberProp(props, "scaleX", 100, 25, 200) / 100}, ${boundedNumberProp(props, "scaleY", 100, 25, 200) / 100})`,
                    }
                  : undefined
              }
            >
              {stringProp(props, "label") || "Klik untuk mengubah label"}
            </span>
            {component === "cta" && stringProp(props, "href") && (
              <small>{stringProp(props, "href")}</small>
            )}
          </div>
        )}
        {component === "video" && (
          <button
            type="button"
            className="page-builder-video-preview"
            onClick={onSettings}
          >
            <Video size={22} />
            <span>{stringProp(props, "url") || "Add URL"}</span>
          </button>
        )}
        {component === "pdf-viewer" && (
          <div
            className="page-builder-pdf-preview"
            data-orientation={stringProp(props, "orientation", "portrait") === "landscape" ? "landscape" : "portrait"}
          >
            <div className="page-builder-pdf-preview-heading">
              <FileText size={23} aria-hidden="true" />
              <div>
                <strong>{stringProp(props, "title", "Dokumen PDF")}</strong>
                <span>
                {stringProp(props, "filename") || "Select a document in settings"}
                </span>
              </div>
            </div>
            <div className="page-builder-pdf-preview-body">
              {stringProp(props, "assetId") ? (
                <iframe
                  className="page-builder-pdf-preview-frame"
                  src={pagePdfAssetUrl(stringProp(props, "assetId"))}
                  title={stringProp(props, "title", "PDF preview")}
                  tabIndex={-1}
                  aria-hidden="true"
                  loading="lazy"
                />
              ) : (
                <span>Upload a PDF or choose an existing document.</span>
              )}
            </div>
            <div className="page-builder-pdf-preview-controls" aria-hidden="true">
              <span>Open PDF</span>
              <span>Download PDF</span>
            </div>
          </div>
        )}
        {component === "office-locations" && (
          <OfficeLocator
            title={stringProp(props, "title", "Jaringan Kantor")}
            description={stringProp(props, "description")}
            locations={normalizeOfficeLocations(props.locations)}
            preview
            editorPreview
          />
        )}
        {component === "article-feed" && (
          <ArticleFeedCanvasPreview
            props={props}
            sectionThemeMode={sectionThemeMode}
            sectionBackground={sectionBackground}
            sectionColor={sectionColor}
          />
        )}
        {component === "company-history" && (
          <CompanyHistoryPreview props={props} />
        )}
        {component === "vision-mission" && (
          <VisionMissionPreview props={props} />
        )}
        {component === "form" && <FormPreview props={props} />}
        {component === "accordion" && (
          <div className="page-builder-accordion-preview">
            {stringProp(props, "title") && <strong>{stringProp(props, "title")}</strong>}
            {(Array.isArray(props.items) ? props.items : []).slice(0, 3).map((entry, index) => {
              const item = entry && typeof entry === "object" ? entry as Record<string, unknown> : {};
              return <div className="page-builder-accordion-preview-item" key={String(item.id ?? index)}><span aria-hidden="true">+</span><b>{String(item.question ?? "Pertanyaan baru")}</b></div>;
            })}
            {!Array.isArray(props.items) || props.items.length === 0 ? <span>Add questions in the inspector.</span> : null}
          </div>
        )}
        {component === "feature-card" && (
          <div className={`page-builder-feature-card-preview is-${stringProp(props, "elevation", "subtle")}`}>
            {media && <img className="page-builder-feature-card-preview-image" src={mediaUrl(media, "thumb")} alt={media.alt ?? ""} />}
            {stringProp(props, "badge") && <small className="page-builder-feature-badge">{stringProp(props, "badge")}</small>}
            <span className="page-builder-feature-icon" aria-hidden="true">{stringProp(props, "icon", "shield-check")}</span>
            <strong
              contentEditable
              suppressContentEditableWarning
              onBlur={(event) => onChange({ ...props, title: event.currentTarget.textContent ?? "" })}
            >{stringProp(props, "title", "Judul kartu")}</strong>
            <p
              contentEditable
              suppressContentEditableWarning
              onBlur={(event) => onChange({ ...props, description: event.currentTarget.textContent ?? "" })}
            >{stringProp(props, "description", "Tulis deskripsi singkat")}</p>
            {stringProp(props, "ctaLabel") && <small>{stringProp(props, "ctaLabel")}</small>}
          </div>
        )}
        {component === "callout" && (
          <div className={`page-builder-callout-preview is-${stringProp(props, "variant", "info")}`}>
            <span className="page-builder-callout-icon" aria-hidden="true">{stringProp(props, "icon", "info")}</span>
            <div>
              <strong
                contentEditable
                suppressContentEditableWarning
                onBlur={(event) => onChange({ ...props, title: event.currentTarget.textContent ?? "" })}
              >{stringProp(props, "title", "Judul pengumuman")}</strong>
              <p
                contentEditable
                suppressContentEditableWarning
                onBlur={(event) => onChange({ ...props, message: event.currentTarget.textContent ?? "" })}
              >{stringProp(props, "message", "Tulis informasi penting")}</p>
            </div>
            {stringProp(props, "actionLabel") && <small>{stringProp(props, "actionLabel")}</small>}
          </div>
        )}
        {component === "line" && (
          <div
            className={`page-builder-line ${stringProp(props, "style") === "dashed" ? "is-dashed" : ""}`}
          />
        )}
        {component === "shape" && (
          <div
            className={`page-builder-shape shape-${shape}`}
            style={{
              backgroundColor: stringProp(props, "fill", "#dce4e8"),
              borderRadius: hasRoundedCorners(props)
                ? blockBorderRadius(props)
                : undefined,
            }}
          />
        )}
        {component === "gallery" && (
          <div
            className="page-builder-gallery-preview"
            style={{ borderRadius: blockBorderRadius(props) }}
          >
            {mediaItemsProp(props)
              .slice(0, 3)
              .map((item) => (
                <img
                  key={item.id}
                  src={mediaUrl(item, "medium")}
                  alt={item.alt ?? ""}
                  style={{ borderRadius: blockBorderRadius(props) }}
                />
              ))}
            {!mediaItemsProp(props).length && (
              <span>Configure the gallery in block settings</span>
            )}
          </div>
        )}
        {component === "spacer" && (
          <div className="page-builder-spacer-preview" />
        )}
      </div>
    </div>
  );
}

