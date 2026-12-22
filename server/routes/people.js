import { Router } from 'express';
import { isValidId, normalizeName } from '../utils/validation.js';

export function createPeopleRouter({ PersonModel, ExpenseModel }) {
  const router = Router();

  // GET /api/people - List all people
  router.get('/', async (_req, res, next) => {
    try {
      const people = await PersonModel.find().sort({ createdAt: 1 }).lean();
      res.status(200).json(people);
    } catch (err) {
      next(err);
    }
  });

  // POST /api/people - Add a person (reject duplicates)
  router.post('/', async (req, res, next) => {
    try {
      const name = normalizeName(req.body?.name);
      if (!name) {
        return res.status(400).json({ error: 'Person name is required.' });
      }
      if (name.length > 50) {
        return res.status(400).json({ error: 'Name must be 50 characters or fewer.' });
      }

      const existing = await PersonModel.findOne({
        nameLower: name.toLowerCase(),
      }).lean();
      if (existing) {
        return res.status(400).json({ error: `"${existing.name}" is already in the group.` });
      }

      const created = await PersonModel.create({ name });
      const result = created.toObject ? created.toObject() : created;
      delete result.nameLower;
      return res.status(201).json(result);
    } catch (err) {
      if (err?.code === 11000) {
        return res.status(400).json({ error: 'That person is already in the group.' });
      }
      return next(err);
    }
  });

  // DELETE /api/people/:id - Remove a person and their expenses
  router.delete('/:id', async (req, res, next) => {
    try {
      const { id } = req.params;
      if (!isValidId(id)) {
        return res.status(400).json({ error: 'Invalid person id.' });
      }

      const deleted = await PersonModel.findByIdAndDelete(id).lean();
      if (!deleted) {
        return res.status(404).json({ error: 'Person not found.' });
      }

      const deleteResult = await ExpenseModel.deleteMany({ paidBy: deleted.name });
      await ExpenseModel.updateMany(
        { sharedBy: deleted.name },
        { $pull: { sharedBy: deleted.name } }
      );

      return res.status(200).json({
        message: 'Person and their expenses deleted.',
        deletedPerson: deleted,
        deletedExpensesCount: deleteResult?.deletedCount ?? 0,
      });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
