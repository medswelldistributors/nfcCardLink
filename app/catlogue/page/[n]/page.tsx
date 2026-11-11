import { notFound } from "next/navigation";
import { CataloguePage, catalogueMetadata, extraPages } from "@/components/catalogue/CataloguePage";

type Params = { params: Promise<{ n: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => extraPages(null).map((n) => ({ n }));

export async function generateMetadata({ params }: Params) {
  const { n } = await params;
  return catalogueMetadata({ category: null, page: Number(n) });
}

export default async function Page({ params }: Params) {
  const { n } = await params;
  if (!extraPages(null).includes(n)) notFound();
  return <CataloguePage category={null} page={Number(n)} />;
}
