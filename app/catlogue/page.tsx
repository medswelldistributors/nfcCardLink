import { CataloguePage, catalogueMetadata } from "@/components/catalogue/CataloguePage";

export const metadata = catalogueMetadata({ category: null, page: 1 });

export default function Page() {
  return <CataloguePage category={null} page={1} />;
}
