import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import mongoose from 'mongoose';
import { createApp } from '../app.js';

function createMemoryStore() {
  let people = [];
  let expenses = [];

  function wrapQuery(getRows) {
    let sortSpec = null;
    const query = {
      sort(spec) {
        sortSpec = spec;
        return query;
      },
      lean() {
        return query;
      },
      then(resolve, reject) {
        try {
          let rows = [...getRows()];
          if (sortSpec) {
            rows.sort((a, b) => {
              for (const [key, dir] of Object.entries(sortSpec)) {
                const av = a[key] instanceof Date ? a[key].getTime() : a[key];
                const bv = b[key] instanceof Date ? b[key].getTime() : b[key];
                if (av !== bv) {
                  return av < bv ? -dir : dir;
                }
              }
              return 0;
            });
          }
          resolve(rows.map((r) => ({ ...r })));
        } catch (err) {
          reject(err);
        }
      },
    };
    return query;
  }

  const PersonModel = {
    find() {
      return wrapQuery(() => people);
    },
    findOne(filter) {
      return {
        lean() {
          const match = people.find((p) => p.nameLower === filter.nameLower) || null;
          return Promise.resolve(match ? { ...match } : null);
        },
      };
    },
    async create({ name }) {
      const cleaned = name.trim().replace(/\s+/g, ' ');
      const doc = {
        _id: new mongoose.Types.ObjectId().toString(),
        name: cleaned,
        nameLower: cleaned.toLowerCase(),
        createdAt: new Date(Date.now() + people.length),
        updatedAt: new Date(),
      };
      people.push(doc);
      const copy = { ...doc };
      delete copy.nameLower;
      return copy;
    },
    findByIdAndDelete(id) {
      return {
        lean() {
          const idx = people.findIndex((p) => p._id === id);
          if (idx === -1) return Promise.resolve(null);
          const [removed] = people.splice(idx, 1);
          const copy = { ...removed };
          delete copy.nameLower;
          return Promise.resolve(copy);
        },
      };
    },
  };

  const ExpenseModel = {
    find() {
      return wrapQuery(() => expenses);
    },
    findById(id) {
      return {
        lean() {
          const match = expenses.find((e) => e._id === id) || null;
          return Promise.resolve(match ? { ...match } : null);
        },
      };
    },
    async create(data) {
      const doc = {
        _id: new mongoose.Types.ObjectId().toString(),
        description: data.description,
        amount: data.amount,
        paidBy: data.paidBy,
        sharedBy: [...(data.sharedBy || [])],
        date: data.date ? new Date(data.date) : new Date(),
        createdAt: new Date(Date.now() + expenses.length),
        updatedAt: new Date(),
      };
      expenses.push(doc);
      return { ...doc };
    },
    findByIdAndUpdate(id, update) {
      return {
        lean() {
          const idx = expenses.findIndex((e) => e._id === id);
          if (idx === -1) return Promise.resolve(null);
          expenses[idx] = {
            ...expenses[idx],
            ...update.$set,
            updatedAt: new Date(),
          };
          return Promise.resolve({ ...expenses[idx] });
        },
      };
    },
    findByIdAndDelete(id) {
      return {
        lean() {
          const idx = expenses.findIndex((e) => e._id === id);
          if (idx === -1) return Promise.resolve(null);
          const [removed] = expenses.splice(idx, 1);
          return Promise.resolve({ ...removed });
        },
      };
    },
    async deleteMany(filter) {
      const before = expenses.length;
      expenses = expenses.filter((e) => e.paidBy !== filter.paidBy);
      return { deletedCount: before - expenses.length };
    },
    async updateMany(filter, update) {
      const pullName = update?.$pull?.sharedBy;
      if (!pullName) return { modifiedCount: 0 };
      let modifiedCount = 0;
      expenses = expenses.map((e) => {
        if (Array.isArray(e.sharedBy) && e.sharedBy.includes(pullName)) {
          modifiedCount += 1;
          return { ...e, sharedBy: e.sharedBy.filter((n) => n !== pullName) };
        }
        return e;
      });
      return { modifiedCount };
    },
  };

  return { PersonModel, ExpenseModel };
}

async function startTestServer() {
  const { PersonModel, ExpenseModel } = createMemoryStore();
  const app = createApp({ PersonModel, ExpenseModel });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  return { server, baseUrl };
}

async function request(baseUrl, path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const body = await res.json();
  return { status: res.status, body };
}

test('All 7 API routes handle happy paths, validation (400), and missing IDs (404)', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    // 1. GET /api/people initially empty
    let res = await request(baseUrl, '/api/people');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, []);

    // 2. POST /api/people validation & duplicate rejection
    res = await request(baseUrl, '/api/people', {
      method: 'POST',
      body: JSON.stringify({ name: '   ' }),
    });
    assert.equal(res.status, 400);
    assert.ok(res.body.error);

    const amanRes = await request(baseUrl, '/api/people', {
      method: 'POST',
      body: JSON.stringify({ name: 'Aman' }),
    });
    assert.equal(amanRes.status, 201);
    assert.equal(amanRes.body.name, 'Aman');

    const riyaRes = await request(baseUrl, '/api/people', {
      method: 'POST',
      body: JSON.stringify({ name: 'Riya' }),
    });
    assert.equal(riyaRes.status, 201);

    // Case-insensitive duplicate rejected with 400
    res = await request(baseUrl, '/api/people', {
      method: 'POST',
      body: JSON.stringify({ name: 'aman' }),
    });
    assert.equal(res.status, 400);

    // 3. POST /api/expenses validation checks
    res = await request(baseUrl, '/api/expenses', {
      method: 'POST',
      body: JSON.stringify({ description: '', amount: 500, paidBy: 'Aman' }),
    });
    assert.equal(res.status, 400);

    res = await request(baseUrl, '/api/expenses', {
      method: 'POST',
      body: JSON.stringify({ description: 'Dinner', amount: 0, paidBy: 'Aman' }),
    });
    assert.equal(res.status, 400);

    res = await request(baseUrl, '/api/expenses', {
      method: 'POST',
      body: JSON.stringify({ description: 'Dinner', amount: 900, paidBy: 'Unknown' }),
    });
    assert.equal(res.status, 400);

    // 4. POST /api/expenses valid creates (two dates to verify newest-first order)
    const exp1 = await request(baseUrl, '/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        description: 'Dinner',
        amount: 900,
        paidBy: 'Aman',
        date: '2026-12-20T12:00:00.000Z',
      }),
    });
    assert.equal(exp1.status, 201);

    const exp2 = await request(baseUrl, '/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        description: 'Snacks',
        amount: 300,
        paidBy: 'Riya',
        date: '2026-12-21T12:00:00.000Z',
      }),
    });
    assert.equal(exp2.status, 201);

    // 5. GET /api/expenses returns newest first
    res = await request(baseUrl, '/api/expenses');
    assert.equal(res.status, 200);
    assert.equal(res.body.length, 2);
    assert.equal(res.body[0].description, 'Snacks');
    assert.equal(res.body[1].description, 'Dinner');

    // 6. PUT /api/expenses/:id updates expense and handles 400 / 404
    const fakeId = new mongoose.Types.ObjectId().toString();
    res = await request(baseUrl, `/api/expenses/${fakeId}`, {
      method: 'PUT',
      body: JSON.stringify({ description: 'Updated', amount: 100, paidBy: 'Aman' }),
    });
    assert.equal(res.status, 404);

    res = await request(baseUrl, '/api/expenses/not-an-id', {
      method: 'PUT',
      body: JSON.stringify({ description: 'Updated', amount: 100, paidBy: 'Aman' }),
    });
    assert.equal(res.status, 400);

    res = await request(baseUrl, `/api/expenses/${exp1.body._id}`, {
      method: 'PUT',
      body: JSON.stringify({ description: 'Team Dinner', amount: 950, paidBy: 'Aman' }),
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.description, 'Team Dinner');
    assert.equal(res.body.amount, 950);

    // 7. DELETE /api/people/:id deletes person AND their expenses
    res = await request(baseUrl, `/api/people/${amanRes.body._id}`, {
      method: 'DELETE',
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.deletedExpensesCount, 1);

    res = await request(baseUrl, '/api/expenses');
    assert.equal(res.body.length, 1);
    assert.equal(res.body[0].description, 'Snacks');

    // 8. DELETE /api/expenses/:id deletes remaining expense and returns 404 on repeat
    res = await request(baseUrl, `/api/expenses/${exp2.body._id}`, {
      method: 'DELETE',
    });
    assert.equal(res.status, 200);

    res = await request(baseUrl, `/api/expenses/${exp2.body._id}`, {
      method: 'DELETE',
    });
    assert.equal(res.status, 404);

    // 9. DELETE /api/people/:id returns 404 when id does not exist
    res = await request(baseUrl, `/api/people/${fakeId}`, {
      method: 'DELETE',
    });
    assert.equal(res.status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
