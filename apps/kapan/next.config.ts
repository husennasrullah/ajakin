import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@bareng/app-kit", "@bareng/core", "@bareng/ui"],
};

export default nextConfig;
