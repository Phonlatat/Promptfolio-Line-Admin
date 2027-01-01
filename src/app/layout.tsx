import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import MotionProvider from "@/components/MotionProvider";
import ScrollProgress from "@/components/ScrollProgress";
import PortfolioAssistant from "@/components/PortfolioAssistant";
import RebornMusicPlayer from "@/components/RebornMusicPlayer";
import { LanguageProvider } from "@/components/LanguageProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Promptfolio — Full-Stack Engineering & AI Systems Portfolio",
    template: "%s · Promptfolio",
  },
  description:
    "Personal portfolio and project showcase — full-stack web applications, AI & LINE automation systems, and thoughtful software engineering.",
  openGraph: {
    type: "website",
    locale: "th_TH",
    alternateLocale: ["en_US"],
    siteName: "Promptfolio",
    title: "Promptfolio — Full-Stack Engineering & AI Systems",
    description:
      "ออกแบบและพัฒนาเว็บแอปพลิเคชัน ระบบหลังบ้าน LINE OA Bot และ AI Automation อย่างมืออาชีพ",
  },
  twitter: {
    card: "summary_large_image",
    title: "Promptfolio — Full-Stack Engineering & AI Systems",
    description:
      "Full-stack web applications, AI & LINE automation systems, and clean software engineering.",
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: "/apple-icon",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="th"
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col">
        <LanguageProvider>
          <MotionProvider>
            <ScrollProgress />
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
            <RebornMusicPlayer />
            <PortfolioAssistant />
          </MotionProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
