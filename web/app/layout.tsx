import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kural OPD | Tamil Voice Intake",
  description:
    "Voice-first Tamil and Tanglish outpatient intake so the doctor hears the patient before the consult.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ta">
      <body className="min-h-screen bg-paper text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
