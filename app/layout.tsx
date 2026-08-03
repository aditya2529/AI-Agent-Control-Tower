import type { Metadata } from "next";
import "./globals.css";
import Nav from "@/components/Nav";
import RoleSwitcher from "@/components/RoleSwitcher";
import DemoBanner from "@/components/DemoBanner";

export const metadata: Metadata = {
  title: "AI Agent Control Tower",
  description: "See, control, and audit every AI agent you run.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="flex min-h-screen flex-col">
          <header className="flex items-center justify-between bg-neutral-900 px-4 py-2 text-white">
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-semibold">AI Agent Control Tower</span>
              <span className="text-[11px] text-neutral-400">
                see · control · audit every agent you run
              </span>
            </div>
            <RoleSwitcher />
          </header>

          <DemoBanner />

          <div className="flex flex-1">
            <Nav />
            <main className="min-w-0 flex-1 p-4">{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
