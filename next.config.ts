import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // The "postgres" driver must not be bundled.
  serverExternalPackages: ['postgres'],
  outputFileTracingRoot: process.cwd(),
  turbopack: { root: process.cwd() },
};

export default nextConfig;
