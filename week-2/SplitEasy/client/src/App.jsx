import { useCallback, useEffect, useMemo, useState } from 'react';
import Header from './components/Header';
import SummaryCards from './components/SummaryCards';
import MemberManager from './components/MemberManager';
import ExpenseForm from './components/ExpenseForm';
import ExpenseList from './components/ExpenseList';
import SettlementSummary from './components/SettlementSummary';
import { calculateGroupSummary } from './utils/calculations';
import {
  createExpense,
  createPerson,
  deleteExpense,
  deletePerson,
  fetchExpenses,
  fetchPeople,
  updateExpense,
} from './utils/api';

export default function App() {
  const [members, setMembers] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isResetting, setIsResetting] = useState(false);
  const [apiError, setApiError] = useState('');

  const loadInitialData = useCallback(async () => {
    setIsLoading(true);
    setApiError('');
    try {
      const [peopleData, expensesData] = await Promise.all([
        fetchPeople(),
        fetchExpenses(),
      ]);
      setMembers(Array.isArray(peopleData) ? peopleData : []);
      setExpenses(Array.isArray(expensesData) ? expensesData : []);
    } catch (err) {
      setApiError(err.message || 'Failed to load data from server.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const summary = useMemo(
    () => calculateGroupSummary(members, expenses),
    [members, expenses]
  );

  async function handleAddMember(name) {
    setApiError('');
    const created = await createPerson(name);
    setMembers((prev) => [...prev, created]);
  }

  async function handleRemoveMember(memberId) {
    setApiError('');
    await deletePerson(memberId);
    setMembers((prev) => prev.filter((member) => member.id !== memberId));
    setExpenses((prev) => prev.filter((expense) => expense.paidBy !== memberId));
  }

  async function handleAddExpense({ description, amount, paidBy, date }) {
    setApiError('');
    const created = await createExpense({ description, amount, paidBy, date });
    setExpenses((prev) => [created, ...prev]);
  }

  async function handleUpdateExpense(expenseId, payload) {
    setApiError('');
    const updated = await updateExpense(expenseId, payload);
    setExpenses((prev) =>
      prev.map((expense) => (expense.id === expenseId ? updated : expense))
    );
  }

  async function handleDeleteExpense(expenseId) {
    setApiError('');
    try {
      await deleteExpense(expenseId);
      setExpenses((prev) => prev.filter((expense) => expense.id !== expenseId));
    } catch (err) {
      setApiError(err.message || 'Failed to delete expense.');
    }
  }

  async function handleResetAll() {
    setIsResetting(true);
    setApiError('');
    try {
      const memberIds = new Set(members.map((member) => member.id));
      const orphanExpenses = expenses.filter(
        (expense) => !memberIds.has(expense.paidBy)
      );
      await Promise.all([
        ...members.map((member) => deletePerson(member.id)),
        ...orphanExpenses.map((expense) => deleteExpense(expense.id)),
      ]);
      setMembers([]);
      setExpenses([]);
    } catch (err) {
      setApiError(err.message || 'Failed to reset group data.');
      await loadInitialData();
    } finally {
      setIsResetting(false);
    }
  }

  return (
    <div className="app-shell">
      <div className="app-container">
        <Header
          memberCount={members.length}
          expenseCount={expenses.length}
          isBusy={isLoading || isResetting}
          onResetAll={handleResetAll}
        />

        {isLoading && (
          <div className="status-banner status-banner-info" role="status">
            <span>Loading group members and expenses from MongoDB...</span>
          </div>
        )}

        {apiError && (
          <div className="status-banner status-banner-error" role="alert">
            <span>{apiError}</span>
            <div className="status-banner-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={loadInitialData}
              >
                Retry
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setApiError('')}
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        <SummaryCards
          totalExpenses={summary.totalExpenses}
          equalShare={summary.equalShare}
          memberCount={members.length}
          expenseCount={expenses.length}
          settlementsCount={summary.settlements.length}
        />

        <main className="dashboard-grid">
          <div className="dashboard-column">
            <MemberManager
              members={members}
              memberSummaries={summary.memberSummaries}
              isLoading={isLoading}
              onAddMember={handleAddMember}
              onRemoveMember={handleRemoveMember}
            />

            <ExpenseForm
              members={members}
              isLoading={isLoading}
              onAddExpense={handleAddExpense}
            />
          </div>

          <div className="dashboard-column">
            <SettlementSummary
              memberSummaries={summary.memberSummaries}
              receivers={summary.receivers}
              payers={summary.payers}
              settlements={summary.settlements}
              totalExpenses={summary.totalExpenses}
            />

            <ExpenseList
              expenses={expenses}
              members={members}
              isLoading={isLoading}
              onUpdateExpense={handleUpdateExpense}
              onDeleteExpense={handleDeleteExpense}
            />
          </div>
        </main>

        <footer className="app-footer">
          <p>
            SplitEasy · Synced with <code>Express API</code> &amp;{' '}
            <code>MongoDB Atlas</code>.
          </p>
        </footer>
      </div>
    </div>
  );
}
