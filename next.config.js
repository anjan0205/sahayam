/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  // Required for Cloudflare Pages / Static Export
  output: 'export',
  images: {
    unoptimized: true,
  },
  env: {
    VITE_FIREBASE_API_KEY: process.env.VITE_FIREBASE_API_KEY,
    VITE_FIREBASE_AUTH_DOMAIN: process.env.VITE_FIREBASE_AUTH_DOMAIN,
    VITE_FIREBASE_PROJECT_ID: process.env.VITE_FIREBASE_PROJECT_ID,
    VITE_FIREBASE_STORAGE_BUCKET: process.env.VITE_FIREBASE_STORAGE_BUCKET,
    VITE_FIREBASE_MESSAGING_SENDER_ID: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    VITE_FIREBASE_APP_ID: process.env.VITE_FIREBASE_APP_ID,
    VITE_FIREBASE_VAPID_KEY: process.env.VITE_FIREBASE_VAPID_KEY,
    VITE_TWOFACTOR_API_KEY: process.env.VITE_TWOFACTOR_API_KEY,
    VITE_TWOFACTOR_TEMPLATE_NAME: process.env.VITE_TWOFACTOR_TEMPLATE_NAME,
    VITE_APPWRITE_ENDPOINT: process.env.VITE_APPWRITE_ENDPOINT,
    VITE_APPWRITE_PROJECT_ID: process.env.VITE_APPWRITE_PROJECT_ID,
    VITE_APPWRITE_BUCKET_ID: process.env.VITE_APPWRITE_BUCKET_ID,
    VITE_ELEVENLABS_API_KEY: process.env.VITE_ELEVENLABS_API_KEY,
  }

};

export default nextConfig;
