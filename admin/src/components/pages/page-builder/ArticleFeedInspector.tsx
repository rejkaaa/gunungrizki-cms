import { SelectControl } from "@/components/ui/SelectControl";
import { Trash2 } from "lucide-react";
import type { PageBlockProps, PageBuilderBlock } from "@/features/pages/page-layout";
import { useCategories } from "@/features/categories/useCategories";

function stringProp(props: PageBlockProps, key: string) {
  const value = props[key];
  return typeof value === "string" ? value : "";
}

export function ArticleFeedInspector({
  block,
  onPropsChange,
  onDelete,
}: {
  block: PageBuilderBlock;
  onPropsChange: (partial: PageBlockProps) => void;
  onDelete: () => void;
}) {
  const categories = useCategories();
  const categorySlug = stringProp(block.props, "categorySlug");

  return (
    <div className="page-builder-settings-content page-builder-new-inspector page-builder-article-feed-inspector">
      <div className="page-builder-settings-fields">
        <label>
          Article category
          <SelectControl
            value={categorySlug}
            disabled={categories.isPending || !categories.data?.length}
            onChange={(event) =>
              onPropsChange({ categorySlug: event.target.value })
            }
          >
            <option value="">
              {categories.isPending
                ? "Memuat kategori…"
                : categories.data?.length
                  ? "Select a category"
                  : "No categories available"}
            </option>
            {categorySlug &&
            !categories.data?.some((category) => category.slug === categorySlug) ? (
              <option value={categorySlug}>{categorySlug}</option>
            ) : null}
            {categories.data?.map((category) => (
              <option value={category.slug} key={category.id}>
                {category.name}
              </option>
            ))}
          </SelectControl>
        </label>

        {categories.isError ? (
          <p className="page-builder-settings-note" role="alert">
            Kategori gagal dimuat. Coba buka kembali pengaturan blok ini.
          </p>
        ) : null}

        <label>
          Section title
          <input
            value={stringProp(block.props, "title")}
            maxLength={160}
            onChange={(event) => onPropsChange({ title: event.target.value })}
            placeholder="Artikel terbaru"
          />
        </label>

        <label>
          Description <span>(optional)</span>
          <textarea
            rows={3}
            value={stringProp(block.props, "description")}
            maxLength={500}
            onChange={(event) =>
              onPropsChange({ description: event.target.value })
            }
          />
        </label>

        <p className="page-builder-settings-note">
          Artikel terbit dimuat otomatis. Halaman pertama menampilkan 4 kartu
          unggulan; halaman berikutnya menampilkan 9 artikel per halaman.
        </p>

        <button
          type="button"
          className="page-builder-delete-button"
          onClick={onDelete}
        >
          <Trash2 size={14} /> Delete block
        </button>
      </div>
    </div>
  );
}
