import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/en/", "/id/"],
        disallow: ["/community/", "/dashboard/", "/admin/", "/api/"],
      },
    ],
  };
}
