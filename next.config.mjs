/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["firebase-admin", "exceljs"],
  images: {
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
