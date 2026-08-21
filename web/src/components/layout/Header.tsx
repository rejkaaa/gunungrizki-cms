import Link from "next/link";
import { getPublishedPages } from "@/lib/api";

const menu = [
  { href: "/", label: "Beranda" },
  { href: "/profil", label: "Profil" },
  { href: "/produk", label: "Produk" },
  { href: "/artikel", label: "Artikel" },
  { href: "/laporan", label: "Laporan" },
];

export async function Header() {
  const pages = await getPublishedPages();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link href="/" className="text-lg font-bold text-sky-800">
          BPR Gunung Rizki
        </Link>

        <nav className="hidden items-center gap-6 text-sm md:flex">
          <Link href="/" className="text-slate-600 hover:text-sky-700">
            Beranda
          </Link>

          {pages?.map((page) => (
            <div key={page.id} className="group relative">
              <Link
                href={`/${page.slug}`}
                className="text-slate-600 hover:text-sky-700"
              >
                {page.title}
              </Link>

              {page.children && page.children.length > 0 && (
                <div className="invisible absolute left-0 top-full z-50 min-w-48 rounded-md border border-slate-200 bg-white py-1 opacity-0 shadow-lg transition group-hover:visible group-hover:opacity-100">
                  {page.children.map((anak) => (
                    <Link
                      key={anak.id}
                      href={`/${anak.slug}`}
                      className="block px-4 py-2 text-slate-600 hover:bg-slate-50 hover:text-sky-700"
                    >
                      {anak.title}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}

          <Link href="/artikel" className="text-slate-600 hover:text-sky-700">
            Artikel
          </Link>
        </nav>
      </div>
    </header>
  );
}
