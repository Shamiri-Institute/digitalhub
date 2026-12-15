import type { Metadata } from "next";
import { Figtree, Inter } from "next/font/google";
import { CookieConsent } from "#/components/common/cookie-consent";
import { Providers } from "#/components/providers";
import { cn } from "#/lib/utils";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
});
const figtree = Figtree({ subsets: ["latin"], weight: ["600"], variable: "--font-figtree" });

export const metadata: Metadata = {
  title: {
    template: "%s | Shamiri Digital Hub",
    default: "Shamiri Digital Hub",
  },
  description: "The operational back-end for the Shamiri Institute",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={cn("h-full", inter.variable, figtree.variable)}>
      <body className="relative flex min-h-full antialiased" suppressHydrationWarning>
        <Providers>
          <div className="isolate w-full">{children}</div>
          {/* Also on the login page: the choice comes before any optional tracking starts. */}
          <CookieConsent />
        </Providers>
      </body>
    </html>
  );
}
