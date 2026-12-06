
import { Geist, Geist_Mono } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import "katex/dist/katex.min.css";
import SiteFooter from "@/components/site-footer";
import { ThemeProvider } from "@/components/theme-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = "https://tka.temansiswa.com";

const ogImage = `${siteUrl}/og-image.png`;

export const metadata = {
  metadataBase: new URL(siteUrl),

  title: {
    default: "TKA TryOut",
    template: "%s | TKA TryOut",
  },

  description:
    "Platform simulasi, latihan, dan evaluasi Tes Kemampuan Akademik untuk SD/MI, SMP/MTs, dan SMA/MA/SMK.",

  applicationName: "TKA TryOut by TemanSiswa.Com",

  icons: {
    icon: [{ url: "/icon-temansiswa.png", type: "image/png" }],
    shortcut: [{ url: "/icon-temansiswa.png", type: "image/png" }],
    apple: [{ url: "/icon-temansiswa.png", type: "image/png" }],
  },

  openGraph: {
    type: "website",
    locale: "id_ID",
    url: siteUrl,
    siteName: "TKA TryOut",
    title: "TKA TryOut — SKILL ON • CONFIDENCE ON",
    description:
      "Platform simulasi, latihan, dan evaluasi Tes Kemampuan Akademik untuk SD/MI, SMP/MTs, dan SMA/MA/SMK.",
    images: [
      {
        url: ogImage,
        width: 1200,
        height: 630,
        alt: "TKA TryOut — SKILL ON • CONFIDENCE ON",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "TKA TryOut — SKILL ON • CONFIDENCE ON",
    description:
      "Platform simulasi, latihan, dan evaluasi Tes Kemampuan Akademik.",
    images: [ogImage],
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body
        className="min-h-full flex flex-col"
        suppressHydrationWarning
      >
        <ThemeProvider>
          {children}
          <SiteFooter />
        </ThemeProvider>
        <SpeedInsights />
      </body>
    </html>
  );
}
