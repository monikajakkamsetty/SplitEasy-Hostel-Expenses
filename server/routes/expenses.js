import { Router } from 'express';
import { isValidId, parseExpenseInput } from '../utils/validation.js';

export function createExpensesRouter({ PersonModel, ExpenseModel }) {
  const router = Router();

  // GET /api/expenses - List all expenses, newest first
  router.get('/', async (_req, res, next) => {
    try {
      const expenses = await ExpenseModel.find()
        .sort({ date: -1, createdAt: -1 })
        .lean();
      res.status(200).json(expenses);
    } catch (err) {
      next(err);
    }
  });

  // POST /api/expenses - Add an expense
  router.post('/', async (req, res, next) => {
    try {
      const people = await PersonModel.find().lean();
      const parsed = parseExpenseInput(req.body || {}, people);
      if (parsed.error) {
        return res.status(400).json({ error: parsed.error });
      }

      const created = await ExpenseModel.create(parsed.data);
      const result = created.toObject ? created.toObject() : created;
      return res.status(201).json(result);
    } catch (err) {
      return next(err);
    }
  });

  // PUT /api/expenses/:id - Edit an expense
  router.put('/:id', async (req, res, next) => {
    try {
      const { id } = req.params;
      if (!isValidId(id)) {
        return res.status(400).json({ error: 'Invalid expense id.' });
      }

      const existing = await ExpenseModel.findById(id).lean();
      if (!existing) {
        return res.status(404).json({ error: 'Expense not found.' });
      }

      const people = await PersonModel.find().lean();
      const parsed = parseExpenseInput(req.body || {}, people, existing);
      if (parsed.error) {
        return res.status(400).json({ error: parsed.error });
      }

      const updated = await ExpenseModel.findByIdAndUpdate(
        id,
        { $set: parsed.data },
        { new: true, runValidators: true }
      ).lean();

      if (!updated) {
        return res.status(404).json({ error: 'Expense not found.' });
      }

      return res.status(200).json(updated);
    } catch (err) {
      return next(err);
    }
  });

  // DELETE /api/expenses/:id - Delete an expense
  router.delete('/:id', async (req, res, next) => {
    try {
      const { id } = req.params;
      if (!isValidId(id)) {
        return res.status(400).json({ error: 'Invalid expense id.' });
      }

      const deleted = await ExpenseModel.findByIdAndDelete(id).lean();
      if (!deleted) {
        return res.status(404).json({ error: 'Expense not found.' });
      }

      return res.status(200).json({
        message: 'Expense deleted.',
        id: deleted._id,
      });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
