import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@bareng/app-kit", "@bareng/core", "@bareng/ui"],
  // Admin tokens live in the URL fragment, which browsers never send; these are general hardening.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
