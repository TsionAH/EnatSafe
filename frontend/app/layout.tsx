import type { Metadata } from "next";
import { DM_Sans, Source_Serif_4 } from "next/font/google";
import { AppShell } from "@/components/app-shell";
import { DemoProvider } from "@/features/demo/demo-provider";
import { PROTOTYPE_DISCLOSURE } from "@/lib/disclosure";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-source-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ENATSAFE — DERASH AI",
  description:
    "Your voice. Your safety. Your connection. " + PROTOTYPE_DISCLOSURE,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="am" className={`${dmSans.variable} ${sourceSerif.variable}`}>
      <body
        className="bg-cream text-ink antialiased"
        style={{
          fontFamily: "var(--font-dm-sans), var(--font-sans)",
        }}
      >
        <DemoProvider>
          <AppShell>{children}</AppShell>
        </DemoProvider>
      </body>
    </html>
  );
}
