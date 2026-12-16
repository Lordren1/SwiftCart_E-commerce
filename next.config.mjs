/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com", pathname: "/g7xmzkwg/**" },
      { protocol: "https", hostname: "img.clerk.com"}
    ],
  },
};

export default nextConfig;
