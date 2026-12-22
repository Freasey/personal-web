// Stand-in for `undici` (used by @vercel/blob). undici opens its own TLS sockets
// with ALPN, which Cloudflare Workers does not implement, so requests hang.
// The platform's native fetch works everywhere this app runs.
export const fetch: typeof globalThis.fetch = (input, init) =>
  globalThis.fetch(input, init)
