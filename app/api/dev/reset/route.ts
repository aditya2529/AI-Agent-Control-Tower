import { NextResponse } from "next/server";
import { resetStore } from "@/lib/store/store";

export const dynamic = "force-dynamic";

/** Demo/test convenience only — reseeds the in-memory store. */
export async function POST() {
  resetStore();
  return NextResponse.json({ ok: true });
}
