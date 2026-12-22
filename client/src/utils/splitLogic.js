export const MIN_PEOPLE = 2;
export const MAX_PEOPLE = 6;

const EPSILON = 0.005;

export function roundCurrency(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function formatAmount(amount, currencySymbol = '₹') {
  const num = roundCurrency(amount || 0);
  const absNum = Math.abs(num);
  const isWhole = Math.abs(absNum - Math.round(absNum)) < EPSILON;
  const locale = currencySymbol === '₹' ? 'en-IN' : 'en-US';
  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(absNum);

  return `${num < -EPSILON ? '-' : ''}${currencySymbol}${formatted}`;
}

export function formatDateLabel(dateValue) {
  if (!dateValue) return '';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function toDateInputValue(dateValue) {
  const date = dateValue ? new Date(dateValue) : new Date();
  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString().slice(0, 10);
  }
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function sortExpensesByDate(expenses = [], order = 'newest') {
  const direction = order === 'oldest' ? 1 : -1;
  return [...expenses].sort((a, b) => {
    const aTime = new Date(a?.date || a?.createdAt || 0).getTime();
    const bTime = new Date(b?.date || b?.createdAt || 0).getTime();
    if (aTime !== bTime) {
      return (aTime - bTime) * direction;
    }
    const aCreated = new Date(a?.createdAt || 0).getTime();
    const bCreated = new Date(b?.createdAt || 0).getTime();
    return (aCreated - bCreated) * direction;
  });
}

/**
 * Resolves the effective list of participants sharing an expense.
 * Falls back to all current group members if sharedBy is omitted or empty.
 */
export function resolveParticipants(expense, people) {
  if (!Array.isArray(people) || people.length === 0) return [];
  if (!Array.isArray(expense?.sharedBy) || expense.sharedBy.length === 0) {
    return [...people];
  }
  const peopleSet = new Set(people);
  const valid = expense.sharedBy.filter((name) => peopleSet.has(name));
  return valid.length > 0 ? valid : [...people];
}

/**
 * Derives totals, per-person shares, and net balances directly from the
 * people and expenses arrays so derived numbers never go out of sync.
 */
export function calculateSummary(people = [], expenses = []) {
  const safePeople = Array.isArray(people) ? people : [];
  const safeExpenses = Array.isArray(expenses) ? expenses : [];

  const acc = new Map();
  safePeople.forEach((person) => {
    acc.set(person, { paidRaw: 0, shareRaw: 0 });
  });

  let totalRaw = 0;
  let hasCustomSplits = false;

  for (const expense of safeExpenses) {
    const amount = Number(expense?.amount);
    if (!Number.isFinite(amount) || amount <= 0) continue;

    totalRaw += amount;

    if (acc.has(expense.paidBy)) {
      acc.get(expense.paidBy).paidRaw += amount;
    }

    const participants = resolveParticipants(expense, safePeople);
    if (participants.length > 0) {
      if (participants.length < safePeople.length) {
        hasCustomSplits = true;
      }
      const eachShare = amount / participants.length;
      for (const participant of participants) {
        if (acc.has(participant)) {
          acc.get(participant).shareRaw += eachShare;
        }
      }
    }
  }

  const totalSpent = roundCurrency(totalRaw);
  const equalSharePerPerson =
    safePeople.length > 0 ? roundCurrency(totalRaw / safePeople.length) : 0;

  const balances = safePeople.map((name) => {
    const entry = acc.get(name) || { paidRaw: 0, shareRaw: 0 };
    const paid = roundCurrency(entry.paidRaw);
    const share = roundCurrency(entry.shareRaw);
    const net = roundCurrency(entry.paidRaw - entry.shareRaw);

    let status = 'settled';
    if (net > EPSILON) status = 'owed';
    else if (net < -EPSILON) status = 'owes';

    return {
      name,
      paid,
      share,
      balance: Math.abs(net) <= EPSILON ? 0 : net,
      absBalance: Math.abs(net) <= EPSILON ? 0 : roundCurrency(Math.abs(net)),
      status,
    };
  });

  return {
    totalSpent,
    equalSharePerPerson,
    expenseCount: safeExpenses.length,
    hasCustomSplits,
    balances,
  };
}

/**
 * Computes a minimal list of direct transfers to settle all non-zero balances.
 */
export function calculateSettlements(balances = []) {
  const debtors = balances
    .filter((b) => b.balance < -EPSILON)
    .map((b) => ({ name: b.name, remaining: b.absBalance }))
    .sort((a, b) => b.remaining - a.remaining);

  const creditors = balances
    .filter((b) => b.balance > EPSILON)
    .map((b) => ({ name: b.name, remaining: b.absBalance }))
    .sort((a, b) => b.remaining - a.remaining);

  const settlements = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transfer = roundCurrency(Math.min(debtor.remaining, creditor.remaining));

    if (transfer > EPSILON) {
      settlements.push({
        from: debtor.name,
        to: creditor.name,
        amount: transfer,
      });
    }

    debtor.remaining = roundCurrency(debtor.remaining - transfer);
    creditor.remaining = roundCurrency(creditor.remaining - transfer);

    if (debtor.remaining <= EPSILON) i += 1;
    if (creditor.remaining <= EPSILON) j += 1;
  }

  return settlements;
}
