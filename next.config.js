// Only used by the dev server, so an unset or malformed URL must not break builds.
const getDevOrigins = () => {
  try {
    const { hostname } = new URL(process.env.NEXT_PUBLIC_ROOT_URL);
    return hostname ? [hostname] : [];
  } catch {
    return [];
  }
};

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: getDevOrigins(),
  serverExternalPackages: ["serverless-mysql", "mysql"],
  turbopack: {
    root: __dirname,
  },
};

module.exports = nextConfig;
