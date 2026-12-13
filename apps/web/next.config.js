/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Lint runs as its own step (npm run lint in apps/web). The build must not depend on
  // ESLint plugin resolution inside the workspace layout on Vercel.
  eslint: { ignoreDuringBuilds: true },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "picsum.photos" },
      { protocol: "https", hostname: "assets.spized.in" },
    ],
  },
  // Do not bake API_URL into the build. The proxy route reads it at request time,
  // so a production deploy never calls localhost.
};

module.exports = nextConfig;
