import { Link } from "react-router-dom";
import { Plus, Pencil, Trash2 } from "lucide-react";
import {
  useProducts,
  useDeleteProduct,
  LABEL_TIPE,
  type Product,
  type ProductType,
} from "@/features/products/useProducts";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "sonner";
import { useConfirm } from "@/components/ui/ConfirmDialog";

const URUTAN_TIPE: ProductType[] = ["TABUNGAN", "DEPOSITO", "KREDIT"];

export function ProductListPage() {
  const { data: products, isLoading, isError, error } = useProducts();
  const deleteProduct = useDeleteProduct();
  const confirm = useConfirm();

  async function handleDelete(product: Product) {
    const setuju = await confirm({
      judul: "Hapus produk",
      pesan: `"${product.name}" akan dihapus permanen dari daftar produk.`,
      teksSetuju: "Hapus",
      berbahaya: true,
    });

    if (!setuju) return;

    try {
      await deleteProduct.mutateAsync(product.id);
      toast.success("Produk dihapus");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-800">Produk</h1>
          <p className="mt-1 text-sm text-slate-500">
            Layanan tabungan, deposito, dan kredit.
          </p>
        </div>

        <Link
          to="/produk/baru"
          className="flex items-center gap-2 rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          <Plus size={16} />
          Tambah produk
        </Link>
      </div>

      {isLoading && <p className="text-sm text-slate-500">Memuat produk...</p>}

      {isError && (
        <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {getApiErrorMessage(error)}
        </p>
      )}

      {products && products.length === 0 && (
        <div className="rounded-lg border border-dashed border-slate-300 p-12 text-center">
          <p className="text-slate-600">Belum ada produk.</p>
          <Link
            to="/produk/baru"
            className="mt-2 inline-block text-sm font-medium text-brand-600 hover:underline"
          >
            Tambah produk pertama
          </Link>
        </div>
      )}

      {products && products.length > 0 && (
        <div className="space-y-8">
          {URUTAN_TIPE.map((tipe) => {
            const items = products.filter((p) => p.type === tipe);

            if (items.length === 0) return null;

            return (
              <section key={tipe}>
                <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
                  {LABEL_TIPE[tipe]}
                </h2>

                <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                  <table className="w-full text-sm">
                    <tbody className="divide-y divide-slate-100">
                      {items.map((product) => (
                        <tr key={product.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <p className="font-medium text-slate-800">
                              {product.name}
                            </p>
                            {product.summary && (
                              <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                                {product.summary}
                              </p>
                            )}
                          </td>

                          <td className="w-24 px-4 py-3">
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                                product.status === "PUBLISHED"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {product.status === "PUBLISHED"
                                ? "Terbit"
                                : "Draf"}
                            </span>
                          </td>

                          <td className="w-20 px-4 py-3 text-slate-500">
                            #{product.order}
                          </td>

                          <td className="w-24 px-4 py-3">
                            <div className="flex justify-end gap-1">
                              <Link
                                to={`/produk/${product.id}`}
                                className="rounded p-2 text-slate-500 hover:bg-slate-100"
                                title="Ubah"
                              >
                                <Pencil size={16} />
                              </Link>
                              <button
                                onClick={() => handleDelete(product)}
                                className="rounded p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
                                title="Hapus"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
