import { useState } from "react";
import { HelpCircle, History, LayoutTemplate, Mail, Megaphone, Plus } from "lucide-react";
import type { ActivePageBlockType, PageBuilderBlock, PageBuilderSection } from "@/features/pages/page-layout";
import { ACTIVE_TOOLS } from "./block-utils";
import { DialogShell } from "./DialogShell";

export type SectionTemplateId = "hero" | "features" | "faq" | "promo" | "contact" | "history";

const TEMPLATES: {
  id: SectionTemplateId;
  name: string;
  description: string;
  icon: typeof LayoutTemplate;
}[] = [
  { id: "hero", name: "Hero banner", description: "Judul, ringkasan, dan tombol tindakan.", icon: LayoutTemplate },
  { id: "features", name: "3 fitur unggulan", description: "Tiga kartu manfaat dalam satu baris.", icon: LayoutTemplate },
  { id: "faq", name: "FAQ accordion", description: "Daftar pertanyaan yang dapat dibuka.", icon: HelpCircle },
  { id: "promo", name: "Callout promo", description: "Banner informasi dengan tautan tindakan.", icon: Megaphone },
  { id: "contact", name: "Formulir kontak", description: "Formulir kontak dengan kolom dasar.", icon: Mail },
  { id: "history", name: "Sejarah Perusahaan", description: "Timeline perusahaan dengan posisi dan lebar yang sudah ditata.", icon: History },
];

export function BlockLibraryDrawer({
  onClose,
  onAddBlock,
  onAddTemplate,
}: {
  onClose: () => void;
  onAddBlock: (type: ActivePageBlockType) => void;
  onAddTemplate: (id: SectionTemplateId) => void;
}) {
  const [tab, setTab] = useState<"blocks" | "templates">("blocks");

  return (
    <DialogShell
      title="Tambahkan ke halaman"
      onClose={onClose}
      mode="drawer"
    >
      <div className="page-builder-library-tabs" role="tablist" aria-label="Jenis konten">
        <button type="button" role="tab" aria-selected={tab === "blocks"} onClick={() => setTab("blocks")}>
          Blok satuan
        </button>
        <button type="button" role="tab" aria-selected={tab === "templates"} onClick={() => setTab("templates")}>
          Template section
        </button>
      </div>
      <div className="page-builder-library-content">
        {tab === "blocks" ? (
          <div className="page-builder-library-list">
            {ACTIVE_TOOLS.map(({ type, label, description, icon: Icon }) => (
              <button type="button" key={type} onClick={() => onAddBlock(type)}>
                <span className="page-builder-tool-icon"><Icon size={17} /></span>
                <span className="page-builder-tool-copy">
                  <strong>{label}</strong>
                  <small>{description}</small>
                </span>
                <Plus size={16} aria-hidden="true" />
              </button>
            ))}
          </div>
        ) : (
          <div className="page-builder-library-list">
            {TEMPLATES.map(({ id, name, description, icon: Icon }) => (
              <button type="button" key={id} onClick={() => onAddTemplate(id)}>
                <span className="page-builder-tool-icon"><Icon size={17} /></span>
                <span className="page-builder-tool-copy">
                  <strong>{name}</strong>
                  <small>{description}</small>
                </span>
                <Plus size={16} aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </div>
    </DialogShell>
  );
}

export function buildSectionTemplate(
  id: SectionTemplateId,
  sectionFactory: () => PageBuilderSection,
  blockFactory: (type: ActivePageBlockType, section: PageBuilderSection) => PageBuilderBlock,
) {
  const section = sectionFactory();
  const add = (type: ActivePageBlockType) => blockFactory(type, section);
  const place = (
    block: PageBuilderBlock,
    x: number,
    y: number,
    w: number,
    h: number,
    mobileY = y,
  ) => ({
    ...block,
    x,
    y,
    w,
    h,
    mobile: { ...block.mobile, x: 0, y: mobileY, w: 8, h },
  });

  if (id === "hero") {
    section.backgroundColor = "#2B388F";
    section.color = "#ffffff";
    section.minRows = 10;
    section.mobileMinRows = 10;
    section.blocks = [
      place(add("text"), 1, 1, 16, 3, 1),
      place(add("text"), 1, 4, 14, 2, 4),
      place(add("button"), 1, 7, 6, 2, 7),
    ];
    section.blocks[0].props = { ...section.blocks[0].props, html: "<h1>Solusi keuangan untuk kebutuhan Anda</h1>", size: "large" };
    section.blocks[1].props = { ...section.blocks[1].props, html: "<p>Kenali layanan BPR Gunung Rizki dan temukan pilihan yang sesuai.</p>", size: "large" };
    section.blocks[2].props = { ...section.blocks[2].props, label: "Lihat produk", href: "/produk" };
  } else if (id === "features") {
    section.minRows = 8;
    section.mobileMinRows = 22;
    section.blocks = [0, 1, 2].map((index) => {
      const card = place(add("feature-card"), index * 8, 1, 8, 6, index * 7 + 1);
      card.props = {
        ...card.props,
        badge: "Keunggulan",
        title: ["Mudah dijangkau", "Layanan terpercaya", "Sesuai kebutuhan"][index],
        description: "Dapatkan informasi dan layanan dari tim BPR Gunung Rizki.",
      };
      card.mobile = { ...card.mobile, w: 8, h: 6 };
      return card;
    });
  } else if (id === "faq") {
    section.minRows = 8;
    section.mobileMinRows = 8;
    section.blocks = [place(add("accordion"), 2, 1, 20, 7, 1)];
  } else if (id === "promo") {
    section.minRows = 6;
    section.mobileMinRows = 6;
    const callout = place(add("callout"), 1, 1, 22, 4, 1);
    callout.props = {
      ...callout.props,
      variant: "promo",
      icon: "megaphone",
      title: "Informasi layanan",
      message: "Hubungi kami untuk mengetahui informasi terbaru.",
      href: "/kontak",
      actionLabel: "Hubungi kami",
    };
    section.blocks = [callout];
  } else if (id === "history") {
    section.minRows = 24;
    section.mobileMinRows = 24;
    section.blocks = [place(add("company-history"), 0, 0, 24, 24, 0)];
  } else {
    section.minRows = 12;
    section.mobileMinRows = 12;
    section.blocks = [place(add("form"), 2, 1, 20, 10, 1)];
  }
  section.blocks.forEach((block, index) => {
    block.zIndex = index + 1;
    block.mobile.zIndex = index + 1;
  });
  return section;
}
