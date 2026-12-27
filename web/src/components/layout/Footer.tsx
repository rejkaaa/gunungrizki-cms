import { OFFICE_DEFAULT } from "@/lib/footer-data";
import { getPageBySlug } from "@/lib/api";
import Brand from "./Brand";
import FooterView from "./FooterView";

/** Halaman kebijakan privasi dibuat di CMS dengan slug ini; tautan hanya tampil bila sudah terbit. */
const PRIVACY_SLUG = "kebijakan-privasi";

export default async function Footer() {
  const privacyPage = await getPageBySlug(PRIVACY_SLUG);
  return (
    <FooterView
      office={OFFICE_DEFAULT}
      logo={<Brand tone="white" variant="footer" />}
      privacyHref={privacyPage ? `/${PRIVACY_SLUG}` : undefined}
    />
  );
}
