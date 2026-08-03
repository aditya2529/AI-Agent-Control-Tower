import { NextResponse } from "next/server";
import { checkChain } from "@/lib/store/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ ...checkChain(), verifiedAt: new Date().toISOString() });
}
