import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from '../server.ts';

let appPromise: Promise<Awaited<ReturnType<typeof createApp>>> | null = null;

function getApp() {
  if (!appPromise) {
    appPromise = createApp().catch((err) => {
      appPromise = null;
      throw err;
    });
  }
  return appPromise;
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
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
          res.statusCode = 500;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end('Internal Server Error');
        }
        done();
      }
    });
  } catch (err) {
    console.error('Vercel handler initialization error:', err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end('Temporary server initialization failure');
    } else if (!res.writableEnded) {
      res.end();
    }
  }
}
