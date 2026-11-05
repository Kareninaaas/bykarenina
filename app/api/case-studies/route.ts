import { NextResponse } from "next/server";
import { getAllCaseStudies, sortCaseStudies } from "@/lib/cms-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const allStudies = await getAllCaseStudies();
  const sortedList = sortCaseStudies(Object.values(allStudies));
  return NextResponse.json(sortedList);
}


