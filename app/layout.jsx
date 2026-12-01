import { Onest } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import FirebaseAnalytics from "@/components/FirebaseAnalytics";
import "./globals.css";

const onest = Onest({
  subsets: ["latin"],
  variable: "--font-onest",
  display: "swap",
});

export const metadata = {
  title: "Karenina | Product Designer",
  description: " Indonesian designer with 5+ years of experience specializing in gamification and product strategy.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${onest.variable} ${onest.className}`}>
      <body>
        <FirebaseAnalytics />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
