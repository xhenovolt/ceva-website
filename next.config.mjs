const dev = process.env.NODE_ENV === "development";

/** What pages may load. Photos and videos can be anywhere, because staff paste links to them. */
const policy = Object.entries({
  "default-src": "'self'",
  // Next.js starts pages with small scripts inside the page, which change with every build.
  "script-src": `'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src": "'self' 'unsafe-inline'",
  "img-src": "'self' https: data: blob:",
  "media-src": "'self' https: blob:",
  "font-src": "'self' data:",
  // Staff send big files straight to the storage bucket.
  "connect-src": `'self' https://*.neon.tech${dev ? " ws:" : ""}`,
  "frame-src": "'self' https://www.youtube-nocookie.com https://player.vimeo.com https://www.tiktok.com https://www.facebook.com https://www.google.com",
  "worker-src": "'self' blob:",
  "object-src": "'none'",
  "base-uri": "'self'",
  "form-action": "'self'",
  "frame-ancestors": "'self'",
}).map(([name, value]) => `${name} ${value}`).join("; ");

/** The worker that removes backgrounds runs compiled code. Only its own files may do that, not the pages. */
const cutoutPolicy = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; object-src 'none'; base-uri 'none'";

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    agentFeedback: true,
  },
  poweredByHeader: false,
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
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
          // Only this address: other names under cevacdo.org may not be ready for it.
          ...(dev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=31536000" }]),
        ],
      },
      // Files from the bucket have a stricter policy of their own.
      { source: "/((?!media/).*)", headers: [{ key: "Content-Security-Policy", value: policy }] },
      { source: "/cutout/:path*", headers: [{ key: "Content-Security-Policy", value: cutoutPolicy }, { key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] },
    ];
  },
};

export default nextConfig;
