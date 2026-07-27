import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ["@learnos/agents", "@learnos/auth", "@learnos/infrastructure", "@learnos/domain"],
  serverExternalPackages: ["@node-rs/argon2"],
  webpack(config) { config.resolve.extensionAlias = { ".js": [".ts", ".tsx", ".js"] }; config.externals.push({ "@node-rs/argon2": "commonjs @node-rs/argon2" }); return config; },
  typedRoutes: true,
  outputFileTracingRoot: path.resolve(process.cwd(), "../..")
};

export default nextConfig;
