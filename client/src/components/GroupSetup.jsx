import { useState } from 'react';
import { MAX_PEOPLE, MIN_PEOPLE } from '../utils/splitLogic';
import { CURRENCIES, GROUP_THEMES } from '../utils/themes';
import { getAvatarColor, getInitials } from '../utils/avatar';

export default function GroupSetup({
  theme,
  onThemeChange,
  groupName,
  onGroupNameChange,
  currency,
  onCurrencyChange,
  peopleDocs,
  expenses,
  onAddPerson,
  onRemovePerson,
  disabled,
}) {
  const [nameInput, setNameInput] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [pendingConfirm, setPendingConfirm] = useState(null);

  const themeConfig = GROUP_THEMES[theme] || GROUP_THEMES.trip;
  const isAtMax = peopleDocs.length >= MAX_PEOPLE;
  const needsMore = peopleDocs.length < MIN_PEOPLE;

  async function handleSubmit(e) {
    e.preventDefault();
    if (disabled || submitting) return;

    const trimmed = nameInput.trim().replace(/\s+/g, ' ');
    if (!trimmed) {
      setError('Enter a friend’s name to add them.');
      return;
    }
    if (trimmed.length > 50) {
      setError('Name must be 50 characters or fewer.');
      return;
    }
    if (isAtMax) {
      setError(`You can add up to ${MAX_PEOPLE} people in a group.`);
      return;
    }
    const duplicate = peopleDocs.some(
      (person) => person.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      setError(`"${trimmed}" is already in the group.`);
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await onAddPerson(trimmed);
      setNameInput('');
    } catch (err) {
      setError(err.message || 'Could not add person.');
    } finally {
      setSubmitting(false);
    }
  }

  async function performDelete(person) {
    setDeletingId(person._id);
    setError('');
    try {
      await onRemovePerson(person._id);
      setPendingConfirm(null);
    } catch (err) {
      setError(err.message || 'Could not remove person.');
    } finally {
      setDeletingId(null);
    }
  }

  function handleRemoveClick(person) {
    if (disabled || deletingId) return;
    const paidCount = expenses.filter((exp) => exp.paidBy === person.name).length;
    if (paidCount > 0) {
      setPendingConfirm({ person, paidCount });
      setError('');
      return;
    }
    performDelete(person);
  }

  return (
    <section className="card" aria-labelledby="group-setup-heading">
      <div className="card-header">
        <div>
          <div className="card-title-group">
            <h2 id="group-setup-heading" className="card-title">
              Group Setup
            </h2>
            <span className={`count-badge ${needsMore ? 'warn' : 'ready'}`}>
              {peopleDocs.length}/{MAX_PEOPLE} people
              {needsMore ? ` · Need ${MIN_PEOPLE}+` : ''}
            </span>
          </div>
          <p className="card-caption">
            Pick a theme and manage {MIN_PEOPLE} to {MAX_PEOPLE} people saved in MongoDB.
          </p>
        </div>

        <div className="theme-pills" role="group" aria-label="Group theme">
          {Object.values(GROUP_THEMES).map((item) => (
            <button
              key={item.id}
              type="button"
              className={`theme-pill ${theme === item.id ? 'active' : ''}`}
              onClick={() => onThemeChange(item.id)}
            >
              <span aria-hidden="true">{item.emoji}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="group-top-row">
        <div>
          <label htmlFor="group-name-input" className="field-label">
            Group Name
          </label>
          <input
            id="group-name-input"
            type="text"
            className="input"
            value={groupName}
            maxLength={40}
            placeholder={themeConfig.defaultTitle}
            onChange={(e) => onGroupNameChange(e.target.value)}
          />
        </div>

        <form onSubmit={handleSubmit}>
          <label htmlFor="add-person-input" className="field-label">
            Add Person ({peopleDocs.length}/{MAX_PEOPLE})
          </label>
          <div className="add-person-row">
            <input
              id="add-person-input"
              type="text"
              className="input"
              value={nameInput}
              disabled={disabled || isAtMax || submitting}
              placeholder={isAtMax ? 'Group is full (max 6)' : 'e.g. Aman'}
              onChange={(e) => {
                setNameInput(e.target.value);
                if (error) setError('');
              }}
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={disabled || isAtMax || submitting}
            >
              {submitting ? 'Adding...' : 'Add'}
            </button>
          </div>
        </form>

        <div>
          <label htmlFor="currency-select" className="field-label">
            Currency
          </label>
          <select
            id="currency-select"
            className="select"
            value={currency}
            onChange={(e) => onCurrencyChange(e.target.value)}
          >
            {CURRENCIES.map((item) => (
              <option key={item.symbol} value={item.symbol}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="people-chips" aria-label="Group members">
        {peopleDocs.map((person, index) => (
          <div key={person._id} className="person-chip">
            <span
              className="avatar-dot"
              style={{ backgroundColor: getAvatarColor(index) }}
              aria-hidden="true"
            >
              {getInitials(person.name)}
            </span>
            <span>{person.name}</span>
            <button
              type="button"
              className="chip-remove"
              disabled={disabled || deletingId === person._id}
              aria-label={`Remove ${person.name}`}
              title={`Remove ${person.name} (and their expenses)`}
              onClick={() => handleRemoveClick(person)}
            >
              ×
            </button>
          </div>
        ))}
      </div>

      {pendingConfirm && (
        <div className="inline-alert warn-confirm" role="alert">
          <span>
            Removing <strong>{pendingConfirm.person.name}</strong> will also delete{' '}
            {pendingConfirm.paidCount}{' '}
            {pendingConfirm.paidCount === 1 ? 'expense' : 'expenses'} they paid for.
          </span>
          <div className="confirm-actions">
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={deletingId === pendingConfirm.person._id}
              onClick={() => performDelete(pendingConfirm.person)}
            >
              {deletingId === pendingConfirm.person._id ? 'Removing...' : 'Remove All'}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={Boolean(deletingId)}
              onClick={() => setPendingConfirm(null)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="inline-alert error" role="alert">
          {error}
        </div>
      )}
    </section>
  );
}
