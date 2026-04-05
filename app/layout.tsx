import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Geist } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

const barlowCondensed = Barlow_Condensed({
  weight: ["400", "600", "700"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-barlow-condensed",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#132f38",
};

export const metadata: Metadata = {
  title: "DekLineApp",
  description: "Suivi de statistiques de dek hockey",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "DekLineApp",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={cn("dark", "font-sans", geist.variable)}>
      <body className={`${barlowCondensed.variable} font-condensed antialiased`}>
        <div className="mx-auto max-w-[480px] min-h-screen">
          {children}
        </div>
      </body>
    </html>
  );
}
