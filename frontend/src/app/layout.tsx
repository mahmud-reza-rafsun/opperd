import type { Metadata } from "next";
import { Suspense } from "react";
import { Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import GoogleProvider from "@/components/provider/GoogleProvider";
import AppToaster from "@/components/provider/app-toaster";
import { ThemeProvider } from "@/components/provider/ThemeProvider";
import FestivalThemeProvider from "@/components/festival-theme/FestivalThemeProvider";
import SplashScreen from "@/components/provider/SplashScreen";
import VisitorTracker from "@/components/analytics/VisitorTracker";
import AutoTranslate from "@/components/i18n/AutoTranslate";
import { TooltipProvider } from "@/components/ui/tooltip";

const googleSans = Inter({
  variable: "--font-google-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: { default: "Opperd — Buy and Sell Second-Hand Products", template: "%s | Opperd" },
  description:
    "Opperd is a second-hand marketplace. Buy quality pre-loved products at fair prices, or sell your unused items quickly and safely.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={cn(googleSans.variable)} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange>
          <GoogleProvider>
            <SplashScreen />
            <Suspense fallback={null}>
              <VisitorTracker />
            </Suspense>
            <TooltipProvider>
              {/* Festival theme site-wide: banner, popup ar color accent */}
              <FestivalThemeProvider>{children}</FestivalThemeProvider>
            </TooltipProvider>
            <AppToaster />
            <AutoTranslate />
          </GoogleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
