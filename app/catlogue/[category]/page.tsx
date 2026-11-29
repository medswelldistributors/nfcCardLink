import { notFound } from "next/navigation";
import { CataloguePage, catalogueMetadata } from "@/components/catalogue/CataloguePage";
import { CATEGORY_ORDER, isCategoryKey } from "@/lib/catalogue/categories";

type Params = { params: Promise<{ category: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => CATEGORY_ORDER.map((category) => ({ category }));

export async function generateMetadata({ params }: Params) {
  const { category } = await params;
  return isCategoryKey(category) ? catalogueMetadata({ category, page: 1 }) : {};
}

export default async function Page({ params }: Params) {
  const { category } = await params;
  if (!isCategoryKey(category)) notFound();
  return <CataloguePage category={category} page={1} />;
}
