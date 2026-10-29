import { IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata = {
  title: "Karenina | Product Designer",
  description: "I’ve been working as UIUX Designer for 5 Years and through this role I got good opportunity to work with agencies and companies such as BusyPeople LLC, Perum Peruri, Telkom Indonesia, Narasi TV, and Weekend Inc.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={ibmPlexMono.variable}>
      <body>{children}</body>
    </html>
  );
}
