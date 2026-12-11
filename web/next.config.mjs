/** @type {import('next').NextConfig} */
const appRoot = process.cwd();

const nextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  turbopack: {
    root: appRoot
  },
  outputFileTracingRoot: appRoot
};

export default nextConfig;
