import { getAllCaseStudies, sortCaseStudies } from "@/lib/cms-store";
import PortfolioHome from "@/components/PortfolioHome";


export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function Page() {
  const allStudies = await getAllCaseStudies();
  const sortedStudies = sortCaseStudies(Object.values(allStudies));

  return <PortfolioHome initialStudies={sortedStudies} />;
}

