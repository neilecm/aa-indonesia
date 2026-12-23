import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdfkit"],
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
        ],
      },
      {
        source: "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:jpg|jpeg|png|gif|svg|webp|ico|woff2?)).*)",
        headers: [
          { key: "Cache-Control", value: "no-store, must-revalidate" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      { source: "/index.htm", destination: "/", permanent: true },
      { source: "/jakarta/index.htm", destination: "/en/meetings?city=jakarta", permanent: true },
      { source: "/jakarta/contact.htm", destination: "/en/contact?region=jakarta", permanent: true },
      { source: "/surabaya/index.htm", destination: "/en/meetings?city=surabaya", permanent: true },
      { source: "/surabaya/contact.htm", destination: "/en/contact?region=surabaya", permanent: true },
      { source: "/loners/contact.htm", destination: "/en/loners", permanent: true },
      { source: "/al-anon/index.htm", destination: "/en/al-anon", permanent: true },
      { source: "/al-anon/contact.htm", destination: "/en/al-anon", permanent: true },
      { source: "/resources/index.htm", destination: "/en/resources", permanent: true },
      { source: "/resources/more-about-aa.htm", destination: "/en/resources#more-about-aa", permanent: true },
      { source: "/bahasa/index.htm", destination: "/id", permanent: true },
      { source: "/bahasa/jakarta/index.htm", destination: "/id/meetings?city=jakarta", permanent: true },
      { source: "/bahasa/jakarta/contact.htm", destination: "/id/contact?region=jakarta", permanent: true },
      { source: "/bahasa/surabaya/index.htm", destination: "/id/meetings?city=surabaya", permanent: true },
      { source: "/bahasa/resources/index.htm", destination: "/id/resources", permanent: true },
      { source: "/bahasa/al-anon/index.htm", destination: "/id/al-anon", permanent: true },
      { source: "/bahasa/loners/contact.htm", destination: "/id/loners", permanent: true },
    ];
  },
};

export default nextConfig;
