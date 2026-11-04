import { OFFICE_DEFAULT } from "@/lib/footer-data";
import Brand from "./Brand";
import FooterView from "./FooterView";

export default function Footer() {
  return (
    <FooterView
      office={OFFICE_DEFAULT}
      logo={<Brand tone="white" variant="footer" />}
    />
  );
}
