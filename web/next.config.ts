import type { NextConfig } from "next";

const backend = new URL(process.env.FLASK_ORIGIN ?? "http://127.0.0.1:5000").origin;
const nextConfig: NextConfig = {
  devIndicators: false,
  turbopack: { root: process.cwd() },
  async rewrites() {
    return {
      beforeFiles: [],
      afterFiles: [],
      fallback: [{ source: "/:path*", destination: `${backend}/:path*` }],
    };
  },
  async headers() {
    return ["/", "/estimates", "/account", "/login", "/admin/login"].map(source => ({
      source,
      headers: [
        { key: "Cache-Control", value: "no-store" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "same-origin" },
      ],
    }));
  },
};

export default nextConfig;

