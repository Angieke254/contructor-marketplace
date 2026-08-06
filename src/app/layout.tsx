import type { Metadata } from "next";
import localFont from "next/font/local";
import { SessionProvider } from "next-auth/react";
import "./globals.css";
import { TopNav } from "@/components/nav/TopNav";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "Contractor Marketplace",
  description: "Post jobs, find contractors, and pay with M-Pesa.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        // Page background uses the dedicated wine ramp; cards/forms float on bg-white.
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen bg-wine-50 text-zinc-900 dark:bg-wine-950 dark:text-zinc-100`}
      >
        <SessionProvider>
          <TopNav />
          <main>{children}</main>
        </SessionProvider>
      </body>
    </html>
  );
}
