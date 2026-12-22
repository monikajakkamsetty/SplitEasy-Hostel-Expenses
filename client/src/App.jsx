import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createExpense,
  createPerson,
  deleteExpense,
  deletePerson,
  fetchExpenses,
  fetchPeople,
  updateExpense,
} from './api/client';
import BalanceView from './components/BalanceView';
import ExpenseForm from './components/ExpenseForm';
import ExpenseList from './components/ExpenseList';
import GroupSetup from './components/GroupSetup';
import TotalsSummary from './components/TotalsSummary';
import { calculateSettlements, calculateSummary } from './utils/splitLogic';
import { GROUP_THEMES, PDF_EXAMPLE_DATA } from './utils/themes';

const PREFS_KEY = 'spliteasy_week2_prefs_v1';

const DEFAULT_PREFS = {
  theme: 'trip',
  groupName: 'Weekend Hangout',
  currency: '₹',
};

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return DEFAULT_PREFS;
    return {
      theme: GROUP_THEMES[parsed.theme] ? parsed.theme : DEFAULT_PREFS.theme,
      groupName:
        typeof parsed.groupName === 'string'
          ? parsed.groupName
          : DEFAULT_PREFS.groupName,
      currency:
        typeof parsed.currency === 'string' && parsed.currency
          ? parsed.currency
          : DEFAULT_PREFS.currency,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export default function App() {
  const [initialPrefs] = useState(() => loadPrefs());
  const [theme, setTheme] = useState(initialPrefs.theme);
  const [groupName, setGroupName] = useState(initialPrefs.groupName);
  const [currency, setCurrency] = useState(initialPrefs.currency);

  const [peopleDocs, setPeopleDocs] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [serverError, setServerError] = useState('');
  const [loadingExample, setLoadingExample] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({ theme, groupName, currency })
      );
    } catch {
      // Ignore storage quota errors.
    }
  }, [theme, groupName, currency]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setServerError('');
    try {
      const [peopleData, expensesData] = await Promise.all([
        fetchPeople(),
        fetchExpenses(),
      ]);
      setPeopleDocs(Array.isArray(peopleData) ? peopleData : []);
      setExpenses(Array.isArray(expensesData) ? expensesData : []);
    } catch (err) {
      setServerError(
        err.message ||
          'Could not connect to the SplitEasy backend. Make sure the server is running.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const personNames = useMemo(
    () => peopleDocs.map((person) => person.name),
    [peopleDocs]
  );

  const summary = useMemo(
    () => calculateSummary(personNames, expenses),
    [personNames, expenses]
  );

  const settlements = useMemo(
    () => calculateSettlements(summary.balances),
    [summary.balances]
  );

  const activeTheme = GROUP_THEMES[theme] || GROUP_THEMES.trip;

  const themeVars = {
    '--accent': activeTheme.accent,
    '--accent-hover': activeTheme.accentHover,
    '--accent-soft': activeTheme.accentSoft,
    '--accent-border': activeTheme.accentBorder,
    '--accent-text': activeTheme.accentText,
  };

  function handleThemeChange(nextThemeId) {
    const prevDefault = GROUP_THEMES[theme]?.defaultTitle;
    const nextDefault = GROUP_THEMES[nextThemeId]?.defaultTitle;
    setTheme(nextThemeId);
    if (
      !groupName.trim() ||
      groupName === prevDefault ||
      groupName === DEFAULT_PREFS.groupName
    ) {
      if (nextDefault) setGroupName(nextDefault);
    }
  }

  async function handleAddPerson(name) {
    try {
      const created = await createPerson(name);
      setPeopleDocs((prev) => [...prev, created]);
      setServerError('');
      return created;
    } catch (err) {
      if (err.isNetworkError) setServerError(err.message);
      throw err;
    }
  }

  async function handleRemovePerson(personId) {
    try {
      const res = await deletePerson(personId);
      const removedName = res?.deletedPerson?.name;
      setPeopleDocs((prev) => prev.filter((p) => p._id !== personId));
      if (removedName) {
        setExpenses((prev) =>
          prev
            .filter((exp) => exp.paidBy !== removedName)
            .map((exp) =>
              Array.isArray(exp.sharedBy)
                ? {
                    ...exp,
                    sharedBy: exp.sharedBy.filter((n) => n !== removedName),
                  }
                : exp
            )
        );
      }
      setServerError('');
    } catch (err) {
      if (err.isNetworkError) setServerError(err.message);
      throw err;
    }
  }

  async function handleAddExpense(payload) {
    try {
      const created = await createExpense(payload);
      setExpenses((prev) => [created, ...prev]);
      setServerError('');
      return created;
    } catch (err) {
      if (err.isNetworkError) setServerError(err.message);
      throw err;
    }
  }

  async function handleUpdateExpense(id, payload) {
    try {
      const updated = await updateExpense(id, payload);
      setExpenses((prev) =>
        prev.map((item) => (item._id === id ? updated : item))
      );
      setServerError('');
      return updated;
    } catch (err) {
      if (err.isNetworkError) setServerError(err.message);
      throw err;
    }
  }

  async function handleDeleteExpense(id) {
    try {
      await deleteExpense(id);
      setExpenses((prev) => prev.filter((item) => item._id !== id));
      setServerError('');
    } catch (err) {
      setServerError(err.message || 'Could not delete expense.');
    }
  }

  async function handleClearExpenses() {
    if (expenses.length === 0) return;
    try {
      await Promise.all(expenses.map((exp) => deleteExpense(exp._id)));
      setExpenses([]);
      setServerError('');
    } catch (err) {
      setServerError(err.message || 'Could not clear all expenses.');
      await loadData();
    }
  }

  async function handleLoadExample() {
    if (loadingExample) return;
    setLoadingExample(true);
    setServerError('');
    try {
      setTheme(PDF_EXAMPLE_DATA.theme);
      setGroupName(PDF_EXAMPLE_DATA.groupName);
      setCurrency(PDF_EXAMPLE_DATA.currency);

      const existingNames = new Set(
        peopleDocs.map((p) => p.name.toLowerCase())
      );

      for (const name of PDF_EXAMPLE_DATA.people) {
        if (!existingNames.has(name.toLowerCase())) {
          await createPerson(name);
        }
      }

      const now = Date.now();
      for (let idx = 0; idx < PDF_EXAMPLE_DATA.expenses.length; idx += 1) {
        const item = PDF_EXAMPLE_DATA.expenses[idx];
        await createExpense({
          ...item,
          date: new Date(now + idx * 1000).toISOString(),
        });
      }

      await loadData();
    } catch (err) {
      setServerError(err.message || 'Could not load sample example.');
    } finally {
      setLoadingExample(false);
    }
  }

  const controlsDisabled = loading || Boolean(serverError && peopleDocs.length === 0 && expenses.length === 0);

  return (
    <div className="app-shell" style={themeVars}>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-icon" aria-hidden="true">
              {activeTheme.emoji}
            </div>
            <div>
              <div className="brand-title">
                <span>SplitEasy</span>
                <span className="brand-badge">{activeTheme.label}</span>
              </div>
              <p className="brand-subtitle">
                {groupName.trim() || activeTheme.defaultTitle} · MongoDB-Synced Tracker
              </p>
            </div>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={loading || loadingExample}
              onClick={handleLoadExample}
            >
              {loadingExample ? 'Loading...' : 'Load Example'}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={loading}
              onClick={loadData}
            >
              Refresh
            </button>
          </div>
        </div>
      </header>

      <main className="main-container">
        {loading && (
          <div className="status-banner loading" role="status">
            <span className="spinner" aria-hidden="true" />
            <span>Loading people and expenses from server...</span>
          </div>
        )}

        {serverError && (
          <div className="status-banner error" role="alert">
            <div>
              <strong>Server connection issue:</strong> {serverError}
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={loadData}
            >
              Retry
            </button>
          </div>
        )}

        <GroupSetup
          theme={theme}
          onThemeChange={handleThemeChange}
          groupName={groupName}
          onGroupNameChange={setGroupName}
          currency={currency}
          onCurrencyChange={setCurrency}
          peopleDocs={peopleDocs}
          expenses={expenses}
          onAddPerson={handleAddPerson}
          onRemovePerson={handleRemovePerson}
          disabled={controlsDisabled}
        />

        <div className="workspace-grid">
          <div className="column-stack">
            <ExpenseForm
              theme={theme}
              currency={currency}
              people={personNames}
              onAddExpense={handleAddExpense}
              disabled={controlsDisabled}
            />

            <ExpenseList
              expenses={expenses}
              people={personNames}
              currency={currency}
              onUpdateExpense={handleUpdateExpense}
              onDeleteExpense={handleDeleteExpense}
              onClearExpenses={handleClearExpenses}
              onLoadExample={handleLoadExample}
              disabled={controlsDisabled}
              loadingExample={loadingExample}
            />
          </div>

          <div className="column-stack sticky-column">
            <TotalsSummary
              totalSpent={summary.totalSpent}
              equalSharePerPerson={summary.equalSharePerPerson}
              personCount={personNames.length}
              expenseCount={summary.expenseCount}
              hasCustomSplits={summary.hasCustomSplits}
              currency={currency}
            />

            <BalanceView
              balances={summary.balances}
              settlements={settlements}
              currency={currency}
              hasCustomSplits={summary.hasCustomSplits}
            />
          </div>
        </div>
      </main>

      <footer className="app-footer">
        <span>SplitEasy · Week 2 (Express + MongoDB Atlas + React)</span>
        <span>Data persists across page refreshes</span>
      </footer>
    </div>
  );
}
