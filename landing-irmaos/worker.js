export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const response = await env.ASSETS.fetch(request);
    const headers = new Headers(response.headers);

    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    headers.set('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
    headers.set('X-Frame-Options', 'SAMEORIGIN');
    headers.set('Cache-Control', url.pathname === '/' ? 'no-cache' : 'public, max-age=3600');

    return new Response(response.body, { status: response.status, headers });
  }
};
