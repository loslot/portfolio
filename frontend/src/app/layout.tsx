import type { Metadata } from "next";
import { Google_Sans, JetBrains_Mono, Kantumruy_Pro } from "next/font/google";

import { MotionProvider } from "@/components/site/motion-provider";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const gsans = Google_Sans({ variable: "--font-gsans", subsets: ["latin"], weight: ["400", "500", "600", "700"], adjustFontFallback: false, fallback: ["system-ui", "Segoe UI", "Helvetica Neue", "Arial", "sans-serif"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], weight: ["400", "500"] });
const khmer = Kantumruy_Pro({ variable: "--font-khmer", subsets: ["khmer"], weight: ["400", "600"] });

export const metadata: Metadata = {
  title: "lotlos-portfolio",
  description: "Portfolio of Los, a full-stack developer and AI Engineer in Cambodia.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`dark ${gsans.variable} ${jetbrains.variable} ${khmer.variable} antialiased`}
    >
      <body className="min-h-dvh bg-bg font-body text-paper">
        <MotionProvider>{children}</MotionProvider>
        <Toaster theme="dark" position="top-right" />
      </body>
    </html>
  );
}
