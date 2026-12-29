import { useCallback, useEffect, useState } from 'react';
import Header from './components/Header';
import AuthPage from './components/AuthPage';
import GroupDashboard from './components/GroupDashboard';
import GroupDetail from './components/GroupDetail';
import {
  clearStoredToken,
  createGroup,
  createGroupExpense,
  deleteGroup,
  deleteGroupExpense,
  fetchCurrentUser,
  fetchGroupExpenses,
  fetchGroups,
  getStoredToken,
  saveStoredToken,
  setUnauthorizedHandler,
  updateGroupExpense,
} from './utils/api';

export default function App() {
  const [user, setUser] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [authNotice, setAuthNotice] = useState('');

  const [groups, setGroups] = useState([]);
  const [isLoadingGroups, setIsLoadingGroups] = useState(false);

  const [activeGroup, setActiveGroup] = useState(null);
  const [groupExpenses, setGroupExpenses] = useState([]);
  const [isLoadingExpenses, setIsLoadingExpenses] = useState(false);

  const [apiError, setApiError] = useState('');

  const handleLogout = useCallback((notice = '') => {
    clearStoredToken();
    setUser(null);
    setGroups([]);
    setActiveGroup(null);
    setGroupExpenses([]);
    setApiError('');
    setAuthNotice(typeof notice === 'string' ? notice : '');
  }, []);

  useEffect(() => {
    setUnauthorizedHandler((message) => {
      handleLogout(message || 'Session expired. Please log in again.');
    });
    return () => setUnauthorizedHandler(null);
  }, [handleLogout]);

  const loadGroups = useCallback(async () => {
    setIsLoadingGroups(true);
    setApiError('');
    try {
      const data = await fetchGroups();
      setGroups(Array.isArray(data) ? data : []);
    } catch (err) {
      setApiError(err.message || 'Failed to load groups.');
    } finally {
      setIsLoadingGroups(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      const token = getStoredToken();
      if (!token) {
        if (active) setIsCheckingAuth(false);
        return;
      }

      try {
        const res = await fetchCurrentUser();
        if (!active) return;
        setUser(res.user);
      } catch {
        if (!active) return;
        clearStoredToken();
        setUser(null);
      } finally {
        if (active) setIsCheckingAuth(false);
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (user) {
      loadGroups();
    }
  }, [user, loadGroups]);

  function handleAuthSuccess({ token, user: authedUser }) {
    saveStoredToken(token);
    setAuthNotice('');
    setApiError('');
    setUser(authedUser);
  }

  async function handleCreateGroup({ name, members }) {
    setApiError('');
    const created = await createGroup({ name, members });
    setGroups((prev) => [created, ...prev]);
  }

  async function handleDeleteGroup(groupId) {
    setApiError('');
    try {
      await deleteGroup(groupId);
      setGroups((prev) => prev.filter((group) => group.id !== groupId));
      if (activeGroup?.id === groupId) {
        setActiveGroup(null);
        setGroupExpenses([]);
      }
    } catch (err) {
      setApiError(err.message || 'Failed to delete group.');
    }
  }

  const loadExpensesForGroup = useCallback(async (group) => {
    setActiveGroup(group);
    setGroupExpenses([]);
    setIsLoadingExpenses(true);
    setApiError('');
    try {
      const expensesData = await fetchGroupExpenses(group.id);
      setGroupExpenses(Array.isArray(expensesData) ? expensesData : []);
    } catch (err) {
      setApiError(err.message || 'Failed to load group expenses.');
    } finally {
      setIsLoadingExpenses(false);
    }
  }, []);

  async function handleAddExpense({ description, amount, paidBy, date }) {
    if (!activeGroup) return;
    setApiError('');
    const created = await createGroupExpense(activeGroup.id, {
      description,
      amount,
      paidBy,
      date,
    });
    setGroupExpenses((prev) => [created, ...prev]);
  }

  async function handleUpdateExpense(expenseId, payload) {
    if (!activeGroup) return;
    setApiError('');
    const updated = await updateGroupExpense(activeGroup.id, expenseId, payload);
    setGroupExpenses((prev) =>
      prev.map((expense) => (expense.id === expenseId ? updated : expense))
    );
  }

  async function handleDeleteExpense(expenseId) {
    if (!activeGroup) return;
    setApiError('');
    try {
      await deleteGroupExpense(activeGroup.id, expenseId);
      setGroupExpenses((prev) =>
        prev.filter((expense) => expense.id !== expenseId)
      );
    } catch (err) {
      setApiError(err.message || 'Failed to delete expense.');
    }
  }

  return (
    <div className="app-shell">
      <div className="app-container">
        <Header user={user} onLogout={() => handleLogout('')} />

        {apiError && (
          <div className="status-banner status-banner-error" role="alert">
            <span>{apiError}</span>
            <div className="status-banner-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  activeGroup ? loadExpensesForGroup(activeGroup) : loadGroups()
                }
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

        {isCheckingAuth ? (
          <div className="status-banner status-banner-info" role="status">
            <span>Verifying your session...</span>
          </div>
        ) : !user ? (
          <AuthPage
            noticeMessage={authNotice}
            onAuthSuccess={handleAuthSuccess}
          />
        ) : activeGroup ? (
          <GroupDetail
            group={activeGroup}
            expenses={groupExpenses}
            isLoadingExpenses={isLoadingExpenses}
            onBackToGroups={() => {
              setActiveGroup(null);
              setGroupExpenses([]);
              setApiError('');
            }}
            onAddExpense={handleAddExpense}
            onUpdateExpense={handleUpdateExpense}
            onDeleteExpense={handleDeleteExpense}
          />
        ) : (
          <GroupDashboard
            groups={groups}
            isLoading={isLoadingGroups}
            onCreateGroup={handleCreateGroup}
            onOpenGroup={loadExpensesForGroup}
            onDeleteGroup={handleDeleteGroup}
          />
        )}

        <footer className="app-footer">
          <p>
            SplitEasy Week 3 · Secured with <code>JWT</code> &amp;{' '}
            <code>MongoDB Atlas</code>.
          </p>
        </footer>
      </div>
    </div>
  );
}
