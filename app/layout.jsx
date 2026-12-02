import { Onest } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { getSiteUrl } from "@/lib/site-url";
import "./globals.css";

const onest = Onest({
  subsets: ["latin"],
  variable: "--font-onest",
  display: "swap",
});

const SITE_DESCRIPTION =
  "Indonesian designer with 5+ years of experience specializing in gamification and product strategy.";

export const metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: "Karenina | Product Designer",
  description: SITE_DESCRIPTION,
  openGraph: {
    title: "Karenina | Product Designer",
    description: SITE_DESCRIPTION,
    url: "/",
    siteName: "Karenina",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Karenina | Product Designer",
    description: SITE_DESCRIPTION,
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${onest.variable} ${onest.className}`}>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
