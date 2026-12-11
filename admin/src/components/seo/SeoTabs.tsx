import { NavLink } from "react-router-dom";
import css from "./Seo.module.css";

/** Tab antar halaman SEO situs: pengaturan umum dan pengalihan. */
export function SeoTabs({ redirectCount }: { redirectCount?: number }) {
  return (
    <nav className={css.tabs} aria-label="SEO sections">
      <NavLink to="/pengaturan-seo" className={({ isActive }) => (isActive ? css.tabOn : css.tab)}>
        General
      </NavLink>
      <NavLink to="/pengalihan" className={({ isActive }) => (isActive ? css.tabOn : css.tab)}>
        Redirects
        {redirectCount !== undefined && <span className={css.tabCount}>{redirectCount}</span>}
      </NavLink>
    </nav>
  );
}
