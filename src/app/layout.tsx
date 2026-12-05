import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "GamerAge.global — Your Games Give Away Your Age",
  description:
    "A 10-screen adaptive quiz that guesses your age from 193 global games spanning 1978 arcades to 2026 blockbusters. Turkish & English.",
  keywords: [
    "gamer age quiz",
    "video game age test",
    "guess my age games",
    "gaming generation",
    "retro games quiz",
  ],
  openGraph: {
    title: "GamerAge.global — Your Games Give Away Your Age",
    description:
      "Tap the games you've played across 10 adaptive screens and find out your gamer age and generation archetype.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "GamerAge.global — Your Games Give Away Your Age",
    description:
      "A global game-history age quiz: 193 games from 1978 to 2026, 10 adaptive screens.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
