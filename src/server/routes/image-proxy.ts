import { Hono } from 'hono';

export const imageProxy = new Hono();

const ALLOWED_IMAGE_HOSTS = new Set(['upload.wikimedia.org', 'thumb.wikimedia.org', 'commons.wikimedia.org']);

imageProxy.get('/', async (c) => {
  const rawUrl = c.req.query('url') ?? '';
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return c.text('Invalid image URL', 400);
  }

  if (parsed.protocol !== 'https:' || !ALLOWED_IMAGE_HOSTS.has(parsed.hostname)) {
    return c.text('Invalid image host', 400);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const upstream = await fetch(parsed.toString(), {
      headers: { 'User-Agent': 'PinItDaily/1.0 (Devvit app)' },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!upstream.ok) {
      return c.text('Image unavailable', 404);
    }
    const contentType = upstream.headers.get('content-type') ?? 'image/jpeg';
    const arrayBuffer = await upstream.arrayBuffer();
    c.header('Content-Type', contentType);
    c.header('Cache-Control', 'public, max-age=86400');
    return c.body(arrayBuffer);
  } catch {
    clearTimeout(timeout);
    return c.text('Failed to fetch image', 400);
  }
});
