import type { Metadata } from "next";
import { DM_Serif_Display, Manrope, Plus_Jakarta_Sans } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

const dmSerif = DM_Serif_Display({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-dm-serif",
  display: "swap",
});

const manrope = Manrope({
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Bumi Charcoal | Coconut Shell Charcoal Briquettes from Indonesia",
  description:
    "PT Bumi Perkasa Nanjaya (Bumi Charcoal) makes and exports coconut shell charcoal briquettes from Central Java, in the shape, size, grade and packaging each buyer needs.",
  keywords: [
    "coconut charcoal briquettes",
    "coconut shell charcoal",
    "charcoal briquettes indonesia",
    "private label charcoal",
    "pt bumi perkasa nanjaya",
    "charcoal exporter indonesia",
  ],
  icons: {
    icon: "/images/logo-bumi-charcoal.webp",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${dmSerif.variable} ${manrope.variable} ${plusJakarta.variable}`}>
      <body className="min-h-[100dvh] bg-[#f4f3f0] text-[#2b2825] antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
