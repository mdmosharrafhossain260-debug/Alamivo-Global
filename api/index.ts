import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Express } from 'express';

const __apiDir = path.dirname(fileURLToPath(import.meta.url));
let appPromise: Promise<Express> | null = null;

function readFallbackSpaHtml(): string | null {
  const candidates = [
    path.join(__apiDir, '_dist-index.html'),
    path.resolve(process.cwd(), 'api', '_dist-index.html'),
    path.resolve(process.cwd(), 'dist', 'index.html'),
    path.resolve(process.cwd(), 'index.html'),
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        const html = fs.readFileSync(p, 'utf8');
        if (html && html.includes('<html')) return html;
      }
    } catch {
      // try next candidate
    }
  }
  return null;
}

async function loadCreateApp(): Promise<() => Promise<Express>> {
  const bundledFile = path.join(__apiDir, '_server.mjs');
  const bundledHref = bundledFile.startsWith('/') ? `file://${bundledFile}` : './_server.mjs';
  const mod = (await import(/* @vite-ignore */ bundledHref)) as { createApp: () => Promise<Express> };
  if (typeof mod?.createApp !== 'function') {
    throw new Error('api/_server.mjs does not export createApp');
  }
  return mod.createApp;
}

function getApp(): Promise<Express> {
  if (!appPromise) {
    appPromise = loadCreateApp()
      .then((createApp) => createApp())
      .catch((err) => {
        appPromise = null;
        throw err;
      });
  }
  return appPromise;
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const reqUrl = String(req.url || '/');
  const isApiReq = reqUrl.startsWith('/api/') || reqUrl === '/api';
  try {
    const app = await getApp();
    await new Promise<void>((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolve();
      };
      res.once('finish', done);
      res.once('close', done);
      try {
        app(req as never, res as never);
      } catch (err) {
        console.error('Express dispatch error:', err);
        if (!res.headersSent) {
          const fallbackHtml = !isApiReq ? readFallbackSpaHtml() : null;
          if (fallbackHtml) {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(fallbackHtml);
          } else {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'text/plain; charset=utf-8');
            res.end('Internal Server Error');
          }
        }
        done();
      }
    });
  } catch (err) {
    console.error('Vercel handler initialization error:', err);
    if (!res.headersSent) {
      const fallbackHtml = !isApiReq ? readFallbackSpaHtml() : null;
      if (fallbackHtml) {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(fallbackHtml);
        return;
      }
      res.statusCode = 500;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end('Temporary server initialization failure');
    } else if (!res.writableEnded) {
      res.end();
    }
  }
}
