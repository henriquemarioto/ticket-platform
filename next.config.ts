import type { NextConfig } from "next";
import { ALLOWED_IMAGE_HOSTS } from "./src/lib/constants/image-hosts";

const nextConfig: NextConfig = {
  output: process.env.BUILD_STANDALONE === "true" ? "standalone" : undefined,
  images: {
    remotePatterns: ALLOWED_IMAGE_HOSTS.map((hostname) => ({ protocol: "https", hostname })),
  },
};

export default nextConfig;
