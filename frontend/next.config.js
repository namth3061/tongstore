/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Client sees `DEBUG` as NEXT_PUBLIC_DEBUG (build time). Explicit NEXT_PUBLIC_DEBUG wins.
  env: {
    NEXT_PUBLIC_DEBUG:
      process.env.NEXT_PUBLIC_DEBUG !== undefined
        ? String(process.env.NEXT_PUBLIC_DEBUG)
        : String(process.env.DEBUG ?? ''),
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'image.qwenlm.ai' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'img.logoipsum.com' },
    ],
  },
};

module.exports = nextConfig;
