import { getStore } from '@netlify/blobs';
import crypto from 'node:crypto';
export const config = { path: '/api/*' };
const json = (d, status = 200) => Response.json(d, { status, headers: { 'cache-control': 'no-store' } });
const env = k => process.env[k] || '';
const sign = exp => crypto.createHmac('sha256', env('SECRET') + env('ADMIN_PASSWORD')).update(String(exp)).digest('hex');
const same = (a, b) => crypto.timingSafeEqual(crypto.createHash('sha256').update(a).digest(), crypto.createHash('sha256').update(b).digest());
const authed = req => {
  const [exp, sig] = (req.headers.get('authorization') || '').replace('Bearer ', '').split('.');
  return !!sig && +exp > Date.now() && same(sig, sign(exp));
};
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'audio/mpeg', 'audio/mp4', 'audio/ogg', 'audio/x-m4a'];
const slugify = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

export default async req => {
  if (!env('ADMIN_EMAIL') || !env('ADMIN_PASSWORD') || env('SECRET').length < 16) return json({ error: 'Faltan variables de entorno en Netlify' }, 500);
  const store = getStore({ name: 'invitaciones', consistency: 'strong' });
  const [, , route, id] = new URL(req.url).pathname.split('/');
  const m = req.method;
  const all = async () => Promise.all((await store.list({ prefix: 'inv/' })).blobs.map(b => store.get(b.key, { type: 'json' })));

  if (route === 'login' && m === 'POST') {
    const b = await req.json().catch(() => ({}));
    const ok = same(String(b.email).toLowerCase(), env('ADMIN_EMAIL').toLowerCase()) & same(String(b.password), env('ADMIN_PASSWORD'));
    if (!ok) { await new Promise(r => setTimeout(r, 1500)); return json({ error: 'Correo o contraseña incorrectos' }, 401); }
    const exp = Date.now() + 8 * 3600e3;
    return json({ token: `${exp}.${sign(exp)}` });
  }
  if (route === 'public' && m === 'GET') {
    const r = (await all()).find(x => x.pub && x.pubSlug === id);
    return r ? json(r.pub) : json({ error: 'Invitación no disponible' }, 404);
  }
  if (route === 'media' && m === 'GET') {
    if (!authed(req) && !(await all()).some(x => x.pub && [x.pub.foto, x.pub.musica].includes(id))) return json({ error: 'No autorizado' }, 401);
    const f = await store.getWithMetadata('media/' + id, { type: 'arrayBuffer' });
    if (!f) return json({ error: 'No existe' }, 404);
    const size = f.data.byteLength, r = /bytes=(\d+)-(\d*)/.exec(req.headers.get('range') || '');
    const h = { 'content-type': f.metadata.type, 'accept-ranges': 'bytes', 'cache-control': 'private, no-store' };
    if (!r) return new Response(f.data, { headers: h });
    const a = +r[1], z = Math.min(r[2] ? +r[2] : size - 1, size - 1);
    return new Response(f.data.slice(a, z + 1), { status: 206, headers: { ...h, 'content-range': `bytes ${a}-${z}/${size}` } });
  }
  if (!authed(req)) return json({ error: 'No autorizado' }, 401);

  if (route === 'media' && m === 'POST') {
    const type = req.headers.get('content-type'), data = await req.arrayBuffer();
    if (!TYPES.includes(type) || data.byteLength > 4e6) return json({ error: 'Usa JPG, PNG, MP3, M4A u OGG de hasta 4 MB' }, 400);
    const key = crypto.randomUUID();
    await store.set('media/' + key, data, { metadata: { type } });
    return json({ id: key });
  }
  if (route === 'inv') {
    if (m === 'GET') return json(await all());
    const old = id ? await store.get('inv/' + id, { type: 'json' }) : null;
    if (id && !old) return json({ error: 'No existe' }, 404);
    if (m === 'DELETE') { await store.delete('inv/' + id); return json({ ok: true }); }
    const b = await req.json();
    const rec = old || { id: crypto.randomUUID(), pub: null };
    rec.data = b.data || {};
    rec.slug = slugify(b.slug || rec.data.nombre) || rec.id.slice(0, 8);
    if (b.action === 'publish') {
      if ((await all()).some(x => x.id !== rec.id && x.pub && x.pubSlug === rec.slug)) return json({ error: 'Ese enlace ya está en uso; cambia el nombre del enlace' }, 409);
      rec.pub = rec.data; rec.pubSlug = rec.slug;
    }
    if (b.action === 'unpublish') rec.pub = null;
    await store.setJSON('inv/' + rec.id, rec);
    return json(rec);
  }
  return json({ error: 'No encontrado' }, 404);
};
