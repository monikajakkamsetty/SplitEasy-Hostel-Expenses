import mongoose from 'mongoose';
import { createApp } from '../server/app.js';

const app = createApp();

let connectionPromise = null;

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
    if (req.url && !req.url.startsWith('/api')) {
      req.url = `/api${req.url.startsWith('/') ? '' : '/'}${req.url}`;
    }
    return app(req, res);
  } catch (err) {
    console.error('Vercel API handler error:', err.message);
    return res.status(500).json({ error: err.message || 'Database connection failed.' });
  }
}
