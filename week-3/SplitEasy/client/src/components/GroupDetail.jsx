import { useMemo } from 'react';
import SummaryCards from './SummaryCards';
import ExpenseForm from './ExpenseForm';
import ExpenseList from './ExpenseList';
import SettlementSummary from './SettlementSummary';
import { calculateGroupSummary } from '../utils/calculations';

export default function GroupDetail({
  group,
  expenses,
  isLoadingExpenses,
  onBackToGroups,
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
}) {
  const members = useMemo(
    () => (group?.members || []).map((name) => ({ id: name, name })),
    [group]
  );

  const summary = useMemo(
    () => calculateGroupSummary(members, expenses),
    [members, expenses]
  );

  return (
    <div className="group-detail-stack">
      <div className="group-banner">
        <div className="group-banner-left">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onBackToGroups}
          >
            ← Back to Groups
          </button>
          <div>
            <h2 className="group-banner-title">{group.name}</h2>
            <p className="group-banner-members">
              Members ({members.length}): {group.members.join(', ')}
            </p>
          </div>
        </div>
      </div>

      <SummaryCards
        totalExpenses={summary.totalExpenses}
        equalShare={summary.equalShare}
        memberCount={members.length}
        expenseCount={expenses.length}
        settlementsCount={summary.settlements.length}
      />

      <main className="dashboard-grid">
        <div className="dashboard-column">
          <ExpenseForm
            members={members}
            isLoading={isLoadingExpenses}
            onAddExpense={onAddExpense}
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
            isLoading={isLoadingExpenses}
            onUpdateExpense={onUpdateExpense}
            onDeleteExpense={onDeleteExpense}
          />
        </div>
      </main>
    </div>
  );
}
