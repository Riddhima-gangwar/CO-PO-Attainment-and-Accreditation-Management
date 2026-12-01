import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Outcome360 | OBE & Accreditation Platform - Lovely Professional University",
  description:
    "Outcome-Based Education (OBE) and NBA/NAAC Accreditation Management Platform for Lovely Professional University",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
