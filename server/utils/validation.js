import mongoose from 'mongoose';

export function isValidId(id) {
  return mongoose.isValidObjectId(id);
}

export function roundCurrency(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function normalizeName(name) {
  if (typeof name !== 'string') return '';
  return name.trim().replace(/\s+/g, ' ');
}

export function parseExpenseInput(body, peopleList, existingExpense = null) {
  const errors = [];

  const rawDescription =
    body.description !== undefined ? body.description : existingExpense?.description;
  const description = typeof rawDescription === 'string' ? rawDescription.trim() : '';
  if (!description) {
    errors.push('Description is required.');
  } else if (description.length > 100) {
    errors.push('Description must be 100 characters or fewer.');
  }

  const rawAmount =
    body.amount !== undefined ? body.amount : existingExpense?.amount;
  const parsedAmount = typeof rawAmount === 'string' && rawAmount.trim() === ''
    ? NaN
    : Number(rawAmount);
  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    errors.push('Amount must be greater than 0.');
  }

  const peopleByLower = new Map(
    peopleList.map((p) => [p.name.toLowerCase(), p.name])
  );

  const rawPaidBy =
    body.paidBy !== undefined ? body.paidBy : existingExpense?.paidBy;
  const paidByInput = normalizeName(rawPaidBy);
  let canonicalPaidBy = '';
  if (!paidByInput) {
    errors.push('paidBy is required.');
  } else if (!peopleByLower.has(paidByInput.toLowerCase())) {
    errors.push(`Unknown person "${paidByInput}". Add them in People first.`);
  } else {
    canonicalPaidBy = peopleByLower.get(paidByInput.toLowerCase());
  }

  let parsedDate = existingExpense?.date ? new Date(existingExpense.date) : new Date();
  if (body.date !== undefined && body.date !== null && body.date !== '') {
    const candidate = new Date(body.date);
    if (Number.isNaN(candidate.getTime())) {
      errors.push('Date must be a valid date.');
    } else {
      parsedDate = candidate;
    }
  }

  let canonicalSharedBy = Array.isArray(existingExpense?.sharedBy)
    ? [...existingExpense.sharedBy]
    : [];
  if (body.sharedBy !== undefined) {
    if (!Array.isArray(body.sharedBy)) {
      errors.push('sharedBy must be an array of person names.');
    } else {
      const seen = new Set();
      const resolved = [];
      for (const entry of body.sharedBy) {
        const cleaned = normalizeName(entry);
        if (!cleaned) continue;
        const matched = peopleByLower.get(cleaned.toLowerCase());
        if (!matched) {
          errors.push(`Unknown person "${cleaned}" in sharedBy.`);
        } else if (!seen.has(matched)) {
          seen.add(matched);
          resolved.push(matched);
        }
      }
      canonicalSharedBy = resolved;
    }
  }

  if (errors.length > 0) {
    return { error: errors[0], errors };
  }

  return {
    data: {
      description,
      amount: roundCurrency(parsedAmount),
      paidBy: canonicalPaidBy,
      sharedBy: canonicalSharedBy,
      date: parsedDate,
    },
  };
}
