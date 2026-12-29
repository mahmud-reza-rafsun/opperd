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
import ChatWidget from "@/components/support/ChatWidget";
import AutoTranslate from "@/components/i18n/AutoTranslate";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_OG_IMAGE,
  SITE_TITLE,
  SITE_URL,
} from "@/lib/seo";

const googleSans = Inter({
  variable: "--font-google-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: "%s | Opperd" },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    locale: "en_US",
    images: [{ url: SITE_OG_IMAGE, alt: SITE_NAME }],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [SITE_OG_IMAGE],
  },
  robots: { index: true, follow: true },
};

// Organization + WebSite structured data — Google jeno Opperd-ke ekta
// marketplace hishebe chinte pare, ar site search box dekhate pare.
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}${SITE_OG_IMAGE}`,
      description: SITE_DESCRIPTION,
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: SITE_URL,
      publisher: { "@id": `${SITE_URL}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${SITE_URL}/products?search={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={cn(googleSans.variable)} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange>
          <GoogleProvider>
            <SplashScreen />
            <Suspense fallback={null}>
              <VisitorTracker />
              <ChatWidget />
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
