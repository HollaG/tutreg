/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: process.env.NEXT_PUBLIC_ROOT_URL
    ? [new URL(process.env.NEXT_PUBLIC_ROOT_URL).hostname]
    : [],
  turbopack: {
    root: __dirname,
  },
};

module.exports = nextConfig;
