import Brand from "./Brand";
import HeaderClient from "./HeaderClient";
import { getPublishedNavigation } from "@/lib/api";
import { buildNavItems } from "./nav";

export default async function Header() {
  const navigation = await getPublishedNavigation();

  return (
    <HeaderClient
      items={buildNavItems(navigation)}
      logoWhite={<Brand tone="white" eager />}
      logoColor={<Brand tone="color" eager />}
    />
  );
}
