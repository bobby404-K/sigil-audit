import type { Metadata } from "next";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sigil — A sigil for every smart contract",
  description:
    "AI-powered, multi-chain smart contract auditor. Open source, MIT licensed, powered by Xiaomi MiMo.",
  metadataBase: new URL("https://sigil.audit"),
  openGraph: {
    title: "Sigil — AI smart contract auditor",
    description:
      "Multi-pass audit with vulnerability, gas, and best-practices lenses. CLI + web + GitHub Action.",
    siteName: "Sigil",
    type: "website",
  },
  // Reports are unguessable URLs but we don't want them indexed.
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="bg-ink text-bone">
      <body className="min-h-screen antialiased">
        <div className="relative z-10">
          <Nav />
          {children}
          <Footer />
        </div>
      </body>
    </html>
  );
}
