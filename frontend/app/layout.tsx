import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { DemoProvider } from "@/features/demo/demo-provider";
import { PROTOTYPE_DISCLOSURE } from "@/lib/disclosure";
import "./globals.css";

export const metadata: Metadata = {
  title: "EnatSafe — Powered by Derash AI",
  description: PROTOTYPE_DISCLOSURE,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <DemoProvider>
          <AppShell>{children}</AppShell>
        </DemoProvider>
      </body>
    </html>
  );
}
