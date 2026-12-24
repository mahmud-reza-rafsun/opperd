import type { Metadata } from "next";
import { Google_Sans } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import GoogleProvider from "@/components/provider/GoogleProvider";
import AppToaster from "@/components/provider/app-toaster";
import { ThemeProvider } from "@/components/provider/ThemeProvider";
import { TooltipProvider } from "@/components/ui/tooltip";
import AuthModal from "@/components/modules/auth/authModal/AuthModal";

const googleSans = Google_Sans({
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
            <TooltipProvider>
              {children}
            </TooltipProvider>
            <AppToaster />
          </GoogleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
