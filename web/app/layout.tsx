import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kural | Care begins when every voice is heard",
  description:
    "A voice-first OPD intake for Tamil Nadu. Patients share their story in Tamil or Tanglish, confirm what was heard, and give care teams a clearer place to begin.",
  applicationName: "Kural OPD",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#102b24",
};

const FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@400;500;600;700;800&family=Noto+Serif+Tamil:wght@500;600;700&display=swap";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href={FONTS_URL} rel="stylesheet" />
      </head>
      <body className="min-h-screen antialiased">
        {children}
      </body>
    </html>
  );
}
