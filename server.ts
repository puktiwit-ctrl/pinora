import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((p) => Number.isNaN(p) || p < 0 || p > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
}

function isPrivateIp(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (net.isIPv4(normalized)) {
    return isPrivateIPv4(normalized);
  }
  if (net.isIPv6(normalized)) {
    if (normalized === '::1' || normalized === '::') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
    if (
      normalized.startsWith('fe8') ||
      normalized.startsWith('fe9') ||
      normalized.startsWith('fea') ||
      normalized.startsWith('feb')
    ) {
      return true;
    }
    if (normalized.startsWith('::ffff:')) {
      const mapped = normalized.slice(7);
      if (net.isIPv4(mapped)) return isPrivateIPv4(mapped);
    }
    return false;
  }
  return true;
}

async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS URLs are allowed.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('URLs with embedded credentials are not allowed.');
  }
  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal'
  ) {
    throw new Error('Internal or local hosts are not permitted.');
  }

  if (net.isIP(host)) {
    if (isPrivateIp(host)) {
      throw new Error('Private IP addresses are not permitted.');
    }
    return parsed;
  }

  const records = await dns.lookup(host, { all: true });
  if (!records.length) {
    throw new Error('Unable to resolve host.');
  }
  for (const record of records) {
    if (isPrivateIp(record.address)) {
      throw new Error('Resolved host points to a private network address.');
    }
  }
  return parsed;
}

async function fetchHtmlSafely(startUrl: string): Promise<{ html: string; finalUrl: URL }> {
  let currentUrl = await assertSafePublicUrl(startUrl);

  for (let hop = 0; hop < 3; hop++) {
    const response = await fetch(currentUrl.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(5000),
      headers: {
        'User-Agent': 'PinoraLinkPreview/1.0 (+https://pinora.app)',
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
      },
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) break;
      const nextUrl = new URL(location, currentUrl);
      currentUrl = await assertSafePublicUrl(nextUrl.toString());
      continue;
    }

    if (!response.ok) {
      return { html: '', finalUrl: currentUrl };
    }

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
      return { html: '', finalUrl: currentUrl };
    }

    const reader = response.body?.getReader();
    if (!reader) {
      return { html: '', finalUrl: currentUrl };
    }

    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    const maxBytes = 256 * 1024;

    while (totalBytes < maxBytes) {
      const { done, value } = await reader.read();
      if (done || !value) break;
      chunks.push(value);
      totalBytes += value.byteLength;
    }
    reader.cancel().catch(() => {});

    const merged = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }

    const html = new TextDecoder('utf-8', { fatal: false }).decode(merged);
    return { html, finalUrl: currentUrl };
  }

  return { html: '', finalUrl: currentUrl };
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractMetaContent(html: string, attrName: string, attrValue: string): string | undefined {
  const escaped = attrValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const patternA = new RegExp(
    `<meta[^>]*${attrName}=["']${escaped}["'][^>]*content=["']([^"']+)["'][^>]*>`,
    'i'
  );
  const patternB = new RegExp(
    `<meta[^>]*content=["']([^"']+)["'][^>]*${attrName}=["']${escaped}["'][^>]*>`,
    'i'
  );
  const match = html.match(patternA) || html.match(patternB);
  return match?.[1] ? decodeHtmlEntities(match[1]) : undefined;
}

function extractYouTubeId(url: URL): string | null {
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  if (host === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0];
    return id && /^[a-zA-Z0-9_-]{6,16}$/.test(id) ? id : null;
  }
  if (host === 'youtube.com' || host === 'm.youtube.com') {
    const v = url.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{6,16}$/.test(v)) return v;
    const parts = url.pathname.split('/').filter(Boolean);
    if ((parts[0] === 'shorts' || parts[0] === 'embed') && parts[1] && /^[a-zA-Z0-9_-]{6,16}$/.test(parts[1])) {
      return parts[1];
    }
  }
  return null;
}

function suggestCategoryAndTags(domain: string, title: string, description: string, isVideo: boolean) {
  const corpus = `${domain} ${title} ${description}`.toLowerCase();
  const tags = new Set<string>();
  let suggestedBoardKeyword = '';

  if (isVideo) tags.add('video');

  if (/(godot|unity|unreal|gamedev|itch\.io|shader|steam|game)/.test(corpus)) {
    suggestedBoardKeyword = 'game';
    tags.add('gamedev');
  } else if (/(japan|tokyo|kyoto|travel|flight|hotel|sakura|booking|airbnb|trip|resort)/.test(corpus)) {
    suggestedBoardKeyword = 'travel';
    tags.add('travel');
  } else if (/(react|typescript|javascript|code|github|dev|tutorial|course|docs|learn|algorithm|programming|udemy)/.test(corpus)) {
    suggestedBoardKeyword = 'study';
    tags.add('learning');
    if (corpus.includes('react')) tags.add('react');
    if (corpus.includes('typescript')) tags.add('typescript');
  } else if (/(figma|notion|linear|slack|jira|product|roadmap|deck|pitch|work|architecture|office)/.test(corpus)) {
    suggestedBoardKeyword = 'work';
    tags.add('work');
    if (corpus.includes('figma')) tags.add('figma');
  } else if (/(dribbble|behance|pinterest|design|color|inspo|aesthetic|interior|art|ui|ux)/.test(corpus)) {
    suggestedBoardKeyword = 'ideas';
    tags.add('inspiration');
    tags.add('design');
  } else if (/(workout|health|fitness|book|habit|recipe|life|wellness|mobility)/.test(corpus)) {
    suggestedBoardKeyword = 'personal';
    tags.add('lifestyle');
  } else if (/(unsplash|pexels|vimeo|spotify|music|media|wallpaper|cinema)/.test(corpus)) {
    suggestedBoardKeyword = 'media';
    tags.add('media');
  }

  const domainTag = domain.split('.')[0]?.replace(/[^a-z0-9]/gi, '').toLowerCase();
  if (domainTag && domainTag.length >= 2 && domainTag.length <= 16) {
    tags.add(domainTag);
  }

  return {
    suggestedBoardKeyword,
    suggestedTags: Array.from(tags).slice(0, 5),
  };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  // Auto Link Preview & Smart Organize API
  app.post('/api/link-preview', async (req, res) => {
    const raw = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    if (!raw || raw.length > 1000) {
      res.status(400).json({ error: 'Please provide a valid URL.' });
      return;
    }

    const normalizedInput = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;

    try {
      const safeUrl = await assertSafePublicUrl(normalizedInput);
      const domain = safeUrl.hostname.replace(/^www\./i, '');
      const youtubeId = extractYouTubeId(safeUrl);
      const isVimeo = /(^|\.)vimeo\.com$/i.test(domain);
      const isVideo = Boolean(youtubeId || isVimeo);

      let title = '';
      let description = '';
      let imageUrl = youtubeId ? `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg` : '';

      try {
        const { html, finalUrl } = await fetchHtmlSafely(safeUrl.toString());
        if (html) {
          const ogTitle =
            extractMetaContent(html, 'property', 'og:title') ||
            extractMetaContent(html, 'name', 'twitter:title');
          const titleTag = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
          title = ogTitle || (titleTag ? decodeHtmlEntities(titleTag) : '');

          description =
            extractMetaContent(html, 'property', 'og:description') ||
            extractMetaContent(html, 'name', 'description') ||
            extractMetaContent(html, 'name', 'twitter:description') ||
            '';

          const rawImg =
            extractMetaContent(html, 'property', 'og:image') ||
            extractMetaContent(html, 'name', 'twitter:image');

          if (rawImg && !imageUrl) {
            try {
              const resolvedImg = new URL(rawImg, finalUrl);
              if (resolvedImg.protocol === 'https:' || resolvedImg.protocol === 'http:') {
                imageUrl = resolvedImg.toString().slice(0, 1000);
              }
            } catch {
              // Ignore malformed image metadata URL
            }
          }
        }
      } catch {
        // Fallback gracefully to hostname / YouTube metadata if target site blocks scraping
      }

      const finalTitle = (title || domain).slice(0, 200);
      const finalDescription = description.slice(0, 400);
      const { suggestedBoardKeyword, suggestedTags } = suggestCategoryAndTags(
        domain,
        finalTitle,
        finalDescription,
        isVideo
      );

      res.json({
        url: safeUrl.toString().slice(0, 1000),
        domain: domain.slice(0, 160),
        title: finalTitle,
        subtitle: finalDescription,
        imageUrl: imageUrl.slice(0, 1000),
        detectedType: isVideo ? 'video' : 'link',
        suggestedBoardKeyword,
        suggestedTags,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Invalid URL.';
      res.status(400).json({ error: message });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Pinora server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer();
