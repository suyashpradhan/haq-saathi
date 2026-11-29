import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Inter, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const devanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Haq Saathi हक़ साथी",
  description:
    "Accident ke baad, aapka haq. A voice guide for the first 72 hours after a road accident in India.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#faf7f2",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="hi" className={`${inter.variable} ${devanagari.variable} h-full antialiased`}>
      <body className="min-h-full">
        {/* Same phone-width layout on every screen size, centred on desktop. */}
        <div className="border-line mx-auto flex min-h-dvh w-full max-w-[480px] flex-col min-[481px]:border-x print:max-w-none print:border-0">
          {children}
        </div>
      </body>
    </html>
  );
}
