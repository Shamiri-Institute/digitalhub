import type { Metadata, Viewport } from "next";
import { Inter, Urbanist } from "next/font/google";
import { CookieConsent } from "#/components/common/cookie-consent";
import { Providers } from "#/components/providers";
import { cn } from "#/lib/utils";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
});
const urbanist = Urbanist({
  subsets: ["latin"],
  weight: ["600"],
  variable: "--font-urbanist",
});

export const metadata: Metadata = {
  title: {
    template: "%s | Shamiri Digital Hub",
    default: "Shamiri Digital Hub",
  },
  description: "The operational back-end for the Shamiri Institute",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={cn("h-full", inter.variable, urbanist.variable)}>
      <body className="relative flex min-h-full antialiased" suppressHydrationWarning>
        <Providers>
          <div className="isolate w-full">{children}</div>
          <CookieConsent />
        </Providers>
      </body>
    </html>
  );
}
