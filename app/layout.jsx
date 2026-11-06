import { IBM_Plex_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import FirebaseAnalytics from "@/components/FirebaseAnalytics";
import "./globals.css";

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata = {
  title: "Karenina | Product Designer",
  description: " Indonesian designer with 5+ years of experience specializing in gamification and product strategy.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={ibmPlexMono.variable}>
      <body>
        <FirebaseAnalytics />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
