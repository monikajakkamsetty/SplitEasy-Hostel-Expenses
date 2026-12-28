import mongoose from 'mongoose';
import { createApp } from '../server/app.js';

const app = createApp();

let connectionPromise = null;

export function normalizeVercelApiUrl(req) {
  const parsed = new URL(req.url || '/', 'http://localhost');
  const queryPath =
    req.query?.__path !== undefined
      ? req.query.__path
      : parsed.searchParams.get('__path');

  if (queryPath !== null && queryPath !== undefined) {
    const suffix = Array.isArray(queryPath) ? queryPath.join('/') : String(queryPath);
    const params = new URLSearchParams(parsed.search);
    params.delete('__path');
    const qs = params.toString();
    const cleanSuffix = suffix.replace(/^\/+/, '');
    return `/api${cleanSuffix ? `/${cleanSuffix}` : ''}${qs ? `?${qs}` : ''}`;
  }

  if (req.url && !req.url.startsWith('/api')) {
    return `/api${req.url.startsWith('/') ? '' : '/'}${req.url}`;
  }
  return req.url || '/api';
}

async function ensureDbConnected() {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('Missing MONGO_URI environment variable.');
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(mongoUri, { bufferCommands: false })
      .then((conn) => {
        console.log('Connected to MongoDB');
        return conn;
      })
      .catch((err) => {
        connectionPromise = null;
        throw err;
      });
  }

  await connectionPromise;
}

export default async function handler(req, res) {
  try {
    await ensureDbConnected();
    req.url = normalizeVercelApiUrl(req);
    return app(req, res);
  } catch (err) {
    console.error('Vercel API handler error:', err.message);
    return res.status(500).json({ error: err.message || 'Database connection failed.' });
  }
}
