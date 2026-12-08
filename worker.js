// Skywatch relay — paste this whole file into a Cloudflare Worker.
// The free plane feeds don't allow web pages to read them directly,
// so this tiny relay fetches the data and passes it back to Skywatch.
// It only talks to the four plane-data sites listed below.

const ALLOWED = ['api.adsb.lol', 'opendata.adsb.fi', 'api.airplanes.live', 'api.adsbdb.com'];
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};

export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });

    let target;
    try {
      target = new URL(new URL(request.url).searchParams.get('u'));
    } catch {
      return new Response('Skywatch relay is running. Add ?u=<feed url>.', { status: 400, headers: CORS });
    }
    if (target.protocol !== 'https:' || !ALLOWED.includes(target.hostname)) {
      return new Response('Host not allowed', { status: 403, headers: CORS });
    }

    const isRoute = target.hostname === 'api.adsbdb.com';
    const upstream = await fetch(target.toString(), {
      headers: { 'User-Agent': 'skywatch-personal-viewer' },
      cf: { cacheTtl: isRoute ? 3600 : 4, cacheEverything: true },
    });

    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        ...CORS,
        'Content-Type': upstream.headers.get('Content-Type') || 'application/json',
        'Cache-Control': isRoute ? 'public, max-age=3600' : 'no-store',
      },
    });
  },
};
