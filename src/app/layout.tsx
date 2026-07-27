/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from "next";
import { IBM_Plex_Sans } from "next/font/google";
import { ConvexClientProvider } from "@/components/convex-client-provider";
import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { AnimatedBackground } from "@/components/motion-reusable";
import "../index.css";

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-ibm-plex",
});

export const metadata: Metadata = {
  title: "VeriOS - Enterprise AI Decision Control Tower",
  description: "Upgrade your enterprise AI decision estate with policy guardrails, consensus metrics, and automated risk control towers.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${ibmPlexSans.variable} antialiased bg-background text-foreground`}>
        <ConvexClientProvider>
          <ThemeProvider attribute="class" defaultTheme="dark" forcedTheme="dark" disableTransitionOnChange>
            <TooltipProvider>
              <AnimatedBackground />
              {children}
              <Sonner />
            </TooltipProvider>
          </ThemeProvider>
        </ConvexClientProvider>
      </body>
    </html>
  );
}
