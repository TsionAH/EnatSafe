import type { Metadata } from "next";
import { PROTOTYPE_DISCLOSURE } from "@/lib/disclosure";
import "./globals.css";

export const metadata: Metadata = {
  title: "EnatSafe — Powered by Derash AI",
  description: PROTOTYPE_DISCLOSURE,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-stone-50 text-stone-900 antialiased">
        {children}
      </body>
    </html>
  );
}
