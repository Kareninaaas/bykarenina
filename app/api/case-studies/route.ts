import { NextResponse } from "next/server";
import { getAllCaseStudies } from "@/lib/cms-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const allStudies = getAllCaseStudies();
  return NextResponse.json(allStudies);
}

