import { notFound } from "next/navigation";
import { CataloguePage, catalogueMetadata, extraPages } from "@/components/catalogue/CataloguePage";
import { CATEGORY_ORDER, isCategoryKey } from "@/lib/catalogue/categories";

type Params = { params: Promise<{ category: string; n: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => CATEGORY_ORDER.flatMap((category) => extraPages(category).map((n) => ({ category, n })));

export async function generateMetadata({ params }: Params) {
  const { category, n } = await params;
  return isCategoryKey(category) ? catalogueMetadata({ category, page: Number(n) }) : {};
}

export default async function Page({ params }: Params) {
  const { category, n } = await params;
  if (!isCategoryKey(category) || !extraPages(category).includes(n)) notFound();
  return <CataloguePage category={category} page={Number(n)} />;
}
