import { useEffect, useMemo, useState } from 'react';
import Header from './components/Header';
import SummaryCards from './components/SummaryCards';
import MemberManager from './components/MemberManager';
import ExpenseForm from './components/ExpenseForm';
import ExpenseList from './components/ExpenseList';
import SettlementSummary from './components/SettlementSummary';
import { calculateGroupSummary, createId, MAX_MEMBERS } from './utils/calculations';
import {
  clearSplitEasyData,
  loadSplitEasyData,
  saveExpenses,
  saveMembers,
} from './utils/storage';

export default function App() {
  const [members, setMembers] = useState(() => loadSplitEasyData().members);
  const [expenses, setExpenses] = useState(() => loadSplitEasyData().expenses);

  useEffect(() => {
    saveMembers(members);
  }, [members]);

  useEffect(() => {
    saveExpenses(expenses);
  }, [expenses]);

  const summary = useMemo(
    () => calculateGroupSummary(members, expenses),
    [members, expenses]
  );

  function handleAddMember(name) {
    setMembers((prev) => {
      if (prev.length >= MAX_MEMBERS) return prev;
      return [...prev, { id: createId('mem'), name }];
    });
  }

  function handleRemoveMember(memberId) {
    const hasExpenses = expenses.some((expense) => expense.paidBy === memberId);
    if (hasExpenses) return;
    setMembers((prev) => prev.filter((member) => member.id !== memberId));
  }

  function handleAddExpense({ description, amount, paidBy }) {
    const newExpense = {
      id: createId('exp'),
      description,
      amount,
      paidBy,
      createdAt: new Date().toISOString(),
    };
    setExpenses((prev) => [newExpense, ...prev]);
  }

  function handleDeleteExpense(expenseId) {
    setExpenses((prev) => prev.filter((expense) => expense.id !== expenseId));
  }

  function handleResetAll() {
    setMembers([]);
    setExpenses([]);
    clearSplitEasyData();
  }

  return (
    <div className="app-shell">
      <div className="app-container">
        <Header
          memberCount={members.length}
          expenseCount={expenses.length}
          onResetAll={handleResetAll}
        />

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
              onAddMember={handleAddMember}
              onRemoveMember={handleRemoveMember}
            />

            <ExpenseForm members={members} onAddExpense={handleAddExpense} />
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
              onDeleteExpense={handleDeleteExpense}
            />
          </div>
        </main>

        <footer className="app-footer">
          <p>
            SplitEasy · Data is automatically saved in your browser via{' '}
            <code>localStorage</code>.
          </p>
        </footer>
      </div>
    </div>
  );
}
