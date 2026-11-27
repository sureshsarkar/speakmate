import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const siteUrl = (process.env.VITE_SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || 'https://speakmate-khaki.vercel.app')
  .trim()
  .replace(/\/$/, '');
const origin = siteUrl ? (siteUrl.startsWith('http') ? siteUrl : `https://${siteUrl}`) : '';
const dist = path.resolve('dist');
await mkdir(dist, { recursive: true });

const sitemapLine = origin ? `\nSitemap: ${origin}/sitemap.xml\n` : '\n';
const robots = `User-agent: *\nAllow: /\nDisallow: /login\nDisallow: /register\nDisallow: /guest\nDisallow: /forgot-password\nDisallow: /reset-password\nDisallow: /verify-email\nDisallow: /onboarding\nDisallow: /home\nDisallow: /practice\nDisallow: /history\nDisallow: /favorites\nDisallow: /profile\nDisallow: /settings\nDisallow: /notifications\nDisallow: /admin${sitemapLine}`;
await writeFile(path.join(dist, 'robots.txt'), robots);

if (origin) {
  const urls = ['/', '/help', '/guidelines'];
  const entries = urls.map((route) => `  <url><loc>${origin}${route}</loc></url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
  await writeFile(path.join(dist, 'sitemap.xml'), xml);
  console.log(`Generated sitemap.xml for ${origin}`);
} else {
  await rm(path.join(dist, 'sitemap.xml'), { force: true });
  console.warn('VITE_SITE_URL is unset; sitemap.xml was not generated. Set it to the production site URL before deployment.');
}
