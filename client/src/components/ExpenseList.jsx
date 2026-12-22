import { useState } from 'react';
import {
  formatAmount,
  formatDateLabel,
  resolveParticipants,
  sortExpensesByDate,
  toDateInputValue,
} from '../utils/splitLogic';

export default function ExpenseList({
  expenses,
  people,
  currency,
  onUpdateExpense,
  onDeleteExpense,
  onClearExpenses,
  onLoadExample,
  disabled,
  loadingExample,
}) {
  const [sortOrder, setSortOrder] = useState('newest');
  const [editingId, setEditingId] = useState(null);
  const [editDesc, setEditDesc] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editPaidBy, setEditPaidBy] = useState('');
  const [editSharedBy, setEditSharedBy] = useState([]);
  const [editError, setEditError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const sortedExpenses = sortExpensesByDate(expenses, sortOrder);

  function startEditing(expense) {
    setEditingId(expense._id);
    setEditDesc(expense.description);
    setEditAmount(String(expense.amount));
    setEditDate(toDateInputValue(expense.date || expense.createdAt));
    setEditPaidBy(expense.paidBy);
    setEditSharedBy(resolveParticipants(expense, people));
    setEditError('');
  }

  function cancelEditing() {
    setEditingId(null);
    setEditError('');
  }

  function toggleEditParticipant(person) {
    setEditError('');
    setEditSharedBy((prev) => {
      if (prev.includes(person)) {
        if (prev.length === 1) {
          setEditError('At least 1 person must share the expense.');
          return prev;
        }
        return prev.filter((item) => item !== person);
      }
      return [...prev, person];
    });
  }

  async function handleSaveEdit(e, id) {
    e.preventDefault();
    if (savingEdit) return;

    const trimmed = editDesc.trim();
    const numericAmount = Number(editAmount);
    if (!trimmed) {
      setEditError('Description cannot be empty.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setEditError('Amount must be greater than 0.');
      return;
    }
    if (!people.includes(editPaidBy)) {
      setEditError('Select who paid.');
      return;
    }

    setSavingEdit(true);
    setEditError('');
    try {
      await onUpdateExpense(id, {
        description: trimmed,
        amount: Math.round((numericAmount + Number.EPSILON) * 100) / 100,
        paidBy: editPaidBy,
        sharedBy: people.filter((p) => editSharedBy.includes(p)),
        date: editDate ? new Date(`${editDate}T12:00:00`).toISOString() : undefined,
      });
      setEditingId(null);
    } catch (err) {
      setEditError(err.message || 'Failed to update expense.');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete(id) {
    if (deletingId) return;
    setDeletingId(id);
    try {
      await onDeleteExpense(id);
      if (editingId === id) {
        setEditingId(null);
      }
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="card" aria-labelledby="expense-list-heading">
      <div className="card-header">
        <div>
          <div className="card-title-group">
            <h2 id="expense-list-heading" className="card-title">
              Expense List
            </h2>
            <span className="count-badge">{expenses.length}</span>
          </div>
          <p className="card-caption">
            Sorted by date — edit or delete any saved expense.
          </p>
        </div>

        {expenses.length > 0 && (
          <div className="list-toolbar">
            <label htmlFor="sort-order" className="sr-only">
              Sort expenses by date
            </label>
            <select
              id="sort-order"
              className="select select-sm"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>

            <button
              type="button"
              className="btn btn-ghost-danger"
              disabled={disabled}
              onClick={onClearExpenses}
            >
              Clear All
            </button>
          </div>
        )}
      </div>

      {expenses.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon" aria-hidden="true">
            🧾
          </div>
          <div className="empty-state-title">No expenses saved yet</div>
          <p className="empty-state-text">
            Add people and your first expense above, or seed the sample scenario
            (Aman, Riya, Karan) into MongoDB.
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={disabled || loadingExample}
            onClick={onLoadExample}
          >
            {loadingExample ? 'Loading Example...' : 'Load Sample Example'}
          </button>
        </div>
      ) : (
        <ul
          className="expense-list"
          style={{ listStyle: 'none', margin: 0, padding: 0 }}
        >
          {sortedExpenses.map((expense) => {
            const isEditing = editingId === expense._id;
            const participants = resolveParticipants(expense, people);
            const isEqualAll =
              people.length > 0 && participants.length === people.length;
            const perShare =
              participants.length > 0
                ? expense.amount / participants.length
                : expense.amount;
            const dateText = formatDateLabel(expense.date || expense.createdAt);

            if (isEditing) {
              return (
                <li key={expense._id} className="expense-item expense-item-editing">
                  <form
                    className="edit-expense-form"
                    onSubmit={(e) => handleSaveEdit(e, expense._id)}
                    noValidate
                  >
                    <div className="form-grid form-grid-three">
                      <div>
                        <label
                          htmlFor={`edit-desc-${expense._id}`}
                          className="field-label"
                        >
                          Description
                        </label>
                        <input
                          id={`edit-desc-${expense._id}`}
                          type="text"
                          className="input"
                          value={editDesc}
                          maxLength={100}
                          onChange={(e) => setEditDesc(e.target.value)}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`edit-amount-${expense._id}`}
                          className="field-label"
                        >
                          Amount ({currency})
                        </label>
                        <input
                          id={`edit-amount-${expense._id}`}
                          type="number"
                          min="0.01"
                          step="any"
                          className="input tabular-nums"
                          value={editAmount}
                          onChange={(e) => setEditAmount(e.target.value)}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`edit-date-${expense._id}`}
                          className="field-label"
                        >
                          Date
                        </label>
                        <input
                          id={`edit-date-${expense._id}`}
                          type="date"
                          className="input"
                          value={editDate}
                          onChange={(e) => setEditDate(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="edit-row-controls">
                      <div style={{ flex: 1, minWidth: 160 }}>
                        <label
                          htmlFor={`edit-paidby-${expense._id}`}
                          className="field-label"
                        >
                          Paid By
                        </label>
                        <select
                          id={`edit-paidby-${expense._id}`}
                          className="select"
                          value={editPaidBy}
                          onChange={(e) => setEditPaidBy(e.target.value)}
                        >
                          {people.map((person) => (
                            <option key={person} value={person}>
                              {person}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <span className="field-label">Split Between</span>
                      <div className="pill-selector">
                        {people.map((person) => {
                          const checked = editSharedBy.includes(person);
                          return (
                            <button
                              key={person}
                              type="button"
                              aria-pressed={checked}
                              className={`select-pill ${checked ? 'selected' : ''}`}
                              onClick={() => toggleEditParticipant(person)}
                            >
                              <span aria-hidden="true">{checked ? '✓' : '+'}</span>
                              <span>{person}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {editError && (
                      <div className="inline-alert error" role="alert">
                        {editError}
                      </div>
                    )}

                    <div className="edit-actions">
                      <button
                        type="submit"
                        className="btn btn-primary btn-sm"
                        disabled={savingEdit}
                      >
                        {savingEdit ? 'Saving...' : 'Save Changes'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={savingEdit}
                        onClick={cancelEditing}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </li>
              );
            }

            return (
              <li key={expense._id} className="expense-item">
                <div className="expense-main">
                  <div className="expense-title-row">
                    <span className="expense-desc">{expense.description}</span>
                    {dateText && <span className="date-badge">{dateText}</span>}
                  </div>
                  <div className="expense-sub">
                    <span>
                      Paid by <strong>{expense.paidBy}</strong>
                    </span>
                    <span aria-hidden="true">•</span>
                    <span className={`split-tag ${isEqualAll ? '' : 'custom'}`}>
                      {isEqualAll
                        ? `Equal split (all ${people.length})`
                        : `Shared by ${participants.join(', ')}`}
                    </span>
                    <span className="tabular-nums">
                      ({formatAmount(perShare, currency)} each)
                    </span>
                  </div>
                </div>

                <div className="expense-actions">
                  <span className="expense-amount tabular-nums">
                    {formatAmount(expense.amount, currency)}
                  </span>
                  <div className="row-buttons">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={disabled}
                      aria-label={`Edit ${expense.description}`}
                      onClick={() => startEditing(expense)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost-danger"
                      disabled={disabled || deletingId === expense._id}
                      aria-label={`Delete ${expense.description}`}
                      onClick={() => handleDelete(expense._id)}
                    >
                      {deletingId === expense._id ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
