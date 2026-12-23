import type { Metadata, Viewport } from "next";
import { LanguageProvider } from "@/components/LanguageProvider";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "Alcoholics Anonymous Indonesia — Jakarta, Surabaya, Bali & Online",
  description:
    "Alcoholics Anonymous (A.A.) Indonesia. Find in-person and Zoom meetings in Jakarta, Tangerang, Surabaya, and across Indonesia. Free, anonymous, open to anyone with a desire to stop drinking.",
  icons: {
    icon: "/aa-logo.jpg",
    apple: "/aa-logo.jpg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="overflow-x-clip">
      <body className="min-h-dvh overflow-x-clip antialiased bg-[#f8fafd] text-[#1f1f1f]">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
