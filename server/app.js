import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import Expense from './models/Expense.js';
import Person from './models/Person.js';
import { createExpensesRouter } from './routes/expenses.js';
import { createPeopleRouter } from './routes/people.js';

export function createApp({
  PersonModel = Person,
  ExpenseModel = Expense,
  corsOrigin = process.env.CLIENT_ORIGIN || '*',
} = {}) {
  const app = express();

  app.use(
    cors({
      origin: corsOrigin === '*' ? true : corsOrigin.split(',').map((s) => s.trim()),
    })
  );
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      dbState: mongoose.connection.readyState,
    });
  });

  app.use('/api/people', createPeopleRouter({ PersonModel, ExpenseModel }));
  app.use('/api/expenses', createExpensesRouter({ PersonModel, ExpenseModel }));

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
    if (err?.name === 'ValidationError') {
      const firstMessage = Object.values(err.errors || {})[0]?.message;
      return res.status(400).json({ error: firstMessage || 'Validation failed.' });
    }
    if (err?.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid identifier format.' });
    }
    console.error('Unhandled server error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}
