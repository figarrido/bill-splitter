import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PROTOTYPE: lets the dev server answer over the tailnet.
  allowedDevOrigins: ["felipes-macbook-pro.onca-mooneye.ts.net"],
  devIndicators: false,
};

export default nextConfig;
