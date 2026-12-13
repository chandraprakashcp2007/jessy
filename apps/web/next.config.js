/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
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
