import { useEffect, useState } from 'react';
import { formatAmount, MIN_PEOPLE, toDateInputValue } from '../utils/splitLogic';
import { GROUP_THEMES } from '../utils/themes';
import { getAvatarColor, getInitials } from '../utils/avatar';

export default function ExpenseForm({
  theme,
  currency,
  people,
  onAddExpense,
  disabled,
}) {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(() => toDateInputValue());
  const [paidBy, setPaidBy] = useState(people[0] || '');
  const [sharedBy, setSharedBy] = useState(people);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const themeConfig = GROUP_THEMES[theme] || GROUP_THEMES.trip;
  const canAddExpense = !disabled && people.length >= MIN_PEOPLE;

  useEffect(() => {
    if (people.length === 0) {
      setPaidBy('');
      setSharedBy([]);
      return;
    }

    if (!people.includes(paidBy)) {
      setPaidBy(people[0]);
    }

    setSharedBy((prev) => {
      const stillInGroup = prev.filter((name) => people.includes(name));
      if (stillInGroup.length === 0 || prev.length >= people.length - 1) {
        return [...people];
      }
      return stillInGroup;
    });
  }, [people, paidBy]);

  const parsedAmount = Number(amount);
  const hasValidPreview =
    Number.isFinite(parsedAmount) && parsedAmount > 0 && sharedBy.length > 0;
  const isSplitAll = people.length > 0 && sharedBy.length === people.length;

  function toggleParticipant(person) {
    setError('');
    setSharedBy((prev) => {
      if (prev.includes(person)) {
        if (prev.length === 1) {
          setError('At least 1 person must share the expense.');
          return prev;
        }
        return prev.filter((item) => item !== person);
      }
      return [...prev, person];
    });
  }

  function handleSelectAll() {
    setError('');
    setSharedBy([...people]);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    if (people.length < MIN_PEOPLE) {
      setError(`Add at least ${MIN_PEOPLE} people in Group Setup first.`);
      return;
    }

    const trimmedDesc = description.trim();
    const numericAmount = Number(amount);

    if (!trimmedDesc) {
      setError('Enter a short description for the expense.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Enter an amount greater than 0.');
      return;
    }
    if (!people.includes(paidBy)) {
      setError('Select who paid for this expense.');
      return;
    }
    if (sharedBy.length === 0) {
      setError('Choose at least 1 person sharing this expense.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await onAddExpense({
        description: trimmedDesc,
        amount: Math.round((numericAmount + Number.EPSILON) * 100) / 100,
        paidBy,
        sharedBy: people.filter((name) => sharedBy.includes(name)),
        date: date ? new Date(`${date}T12:00:00`).toISOString() : undefined,
      });

      setDescription('');
      setAmount('');
      setDate(toDateInputValue());
      setSharedBy([...people]);
    } catch (err) {
      setError(err.message || 'Could not save expense.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card" aria-labelledby="expense-form-heading">
      <div className="card-header">
        <div>
          <h2 id="expense-form-heading" className="card-title">
            Add Expense
          </h2>
          <p className="card-caption">
            Saved to MongoDB — persists across refreshes.
          </p>
        </div>
      </div>

      {people.length < MIN_PEOPLE && !disabled && (
        <div className="inline-alert info" role="status">
          Add at least {MIN_PEOPLE} people in Group Setup above to start adding expenses.
        </div>
      )}

      <form className="form-grid" onSubmit={handleSubmit} noValidate>
        <div className="form-grid form-grid-three">
          <div>
            <label htmlFor="expense-desc" className="field-label">
              Description
            </label>
            <input
              id="expense-desc"
              type="text"
              className="input"
              value={description}
              maxLength={100}
              disabled={!canAddExpense || submitting}
              placeholder={themeConfig.placeholderDesc}
              onChange={(e) => {
                setDescription(e.target.value);
                if (error) setError('');
              }}
            />
          </div>

          <div>
            <label htmlFor="expense-amount" className="field-label">
              Amount
            </label>
            <div className="input-with-prefix">
              <span className="input-prefix" aria-hidden="true">
                {currency}
              </span>
              <input
                id="expense-amount"
                type="number"
                inputMode="decimal"
                min="0.01"
                step="any"
                className="input tabular-nums"
                value={amount}
                disabled={!canAddExpense || submitting}
                placeholder="0"
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (error) setError('');
                }}
              />
            </div>
          </div>

          <div>
            <label htmlFor="expense-date" className="field-label">
              Date
            </label>
            <input
              id="expense-date"
              type="date"
              className="input"
              value={date}
              disabled={!canAddExpense || submitting}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
        </div>

        <div>
          <span className="field-label" id="paid-by-label">
            Who Paid?
          </span>
          <div
            className="pill-selector"
            role="radiogroup"
            aria-labelledby="paid-by-label"
          >
            {people.map((person, index) => (
              <button
                key={person}
                type="button"
                role="radio"
                aria-checked={paidBy === person}
                disabled={!canAddExpense || submitting}
                className={`select-pill ${paidBy === person ? 'selected' : ''}`}
                onClick={() => {
                  setPaidBy(person);
                  if (error) setError('');
                }}
              >
                <span
                  className="avatar-dot"
                  style={{ backgroundColor: getAvatarColor(index) }}
                  aria-hidden="true"
                >
                  {getInitials(person)}
                </span>
                <span>{person}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="split-box">
          <div className="split-box-header">
            <span className="field-label" style={{ marginBottom: 0 }}>
              Split Between ({sharedBy.length}/{people.length})
            </span>
            {!isSplitAll && people.length > 0 && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={submitting}
                onClick={handleSelectAll}
              >
                Select Everyone
              </button>
            )}
          </div>

          <div className="pill-selector" role="group" aria-label="Split between">
            {people.map((person) => {
              const checked = sharedBy.includes(person);
              return (
                <button
                  key={person}
                  type="button"
                  aria-pressed={checked}
                  disabled={!canAddExpense || submitting}
                  className={`select-pill ${checked ? 'selected' : ''}`}
                  onClick={() => toggleParticipant(person)}
                >
                  <span aria-hidden="true">{checked ? '✓' : '+'}</span>
                  <span>{person}</span>
                </button>
              );
            })}
          </div>

          <div className="split-preview tabular-nums">
            {hasValidPreview ? (
              <span>
                {formatAmount(parsedAmount / sharedBy.length, currency)} / person{' '}
                {isSplitAll
                  ? `(split equally among all ${people.length})`
                  : `(split among ${sharedBy.join(', ')})`}
              </span>
            ) : (
              <span>
                {isSplitAll
                  ? 'Splitting equally among everyone in the group.'
                  : `Splitting among ${sharedBy.join(', ')}.`}
              </span>
            )}
          </div>
        </div>

        {error && (
          <div className="inline-alert error" role="alert">
            {error}
          </div>
        )}

        <div className="form-footer">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={!canAddExpense || submitting}
          >
            {submitting ? 'Saving Expense...' : '+ Add Expense'}
          </button>
        </div>
      </form>
    </section>
  );
}
