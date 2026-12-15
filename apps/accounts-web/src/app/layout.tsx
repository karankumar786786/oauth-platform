import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { BRAND } from "@/lib/brand";
import "./globals.css";

// One family for the whole UI; hierarchy comes from weight and size, not a second typeface
const schibsted = Schibsted_Grotesk({
  variable: "--font-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: BRAND.name, template: `%s · ${BRAND.name}` },
  description: `Your ${BRAND.name} account`,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${schibsted.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
