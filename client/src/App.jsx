import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Users,
  PlusCircle,
  Trash2,
  Receipt,
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  CheckCircle2,
  Sparkles,
  LogOut,
  Coins,
  AlertCircle,
  Edit2,
  Calendar,
  X,
  Save,
  ArrowLeft,
  FolderPlus,
  Layers,
  RefreshCw,
  Handshake,
  Check
} from 'lucide-react';

// Use VITE_API_URL in production (Vercel -> Render), or local Vite /api proxy in dev
const rawApiUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '');
const API_BASE = rawApiUrl ? `${rawApiUrl}/api` : '/api';

export default function App() {
  // --- AUTHENTICATION STATE ---
  const [token, setToken] = useState(() => localStorage.getItem('spliteasy_token') || '');
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('spliteasy_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [verifyingSession, setVerifyingSession] = useState(Boolean(localStorage.getItem('spliteasy_token')));

  const [authMode, setAuthMode] = useState('login'); // 'login' or 'register'
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // --- GROUPS STATE ---
  const [groups, setGroups] = useState([]);
  const [groupsLoading, setGroupsLoading] = useState(false);
  const [groupsError, setGroupsError] = useState('');
  const [activeGroup, setActiveGroup] = useState(null);
  const [seedingSample, setSeedingSample] = useState(false);

  // Create Group Form
  const [newGroupName, setNewGroupName] = useState('');
  const [memberInputs, setMemberInputs] = useState(['Aman', 'Riya', 'Karan']);
  const [createGroupError, setCreateGroupError] = useState('');
  const [creatingGroup, setCreatingGroup] = useState(false);

  // --- EXPENSES & SETTLEMENTS STATE (for activeGroup) ---
  const [expenses, setExpenses] = useState([]);
  const [expensesLoading, setExpensesLoading] = useState(false);
  const [expenseError, setExpenseError] = useState('');

  const [settlements, setSettlements] = useState(null);
  const [settlementsLoading, setSettlementsLoading] = useState(false);
  const [settlementsError, setSettlementsError] = useState('');
  const [togglingPaymentKey, setTogglingPaymentKey] = useState('');

  // Add Expense Form
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [sharedBy, setSharedBy] = useState([]);
  const [customSplit, setCustomSplit] = useState(false);
  const [addExpenseError, setAddExpenseError] = useState('');
  const [addingExpense, setAddingExpense] = useState(false);

  // Edit Expense (Stretch Goal)
  const [editingExpense, setEditingExpense] = useState(null);
  const [editDesc, setEditDesc] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editPaidBy, setEditPaidBy] = useState('');
  const [editError, setEditError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // --- LOGOUT HELPER ---
  const handleLogout = useCallback(() => {
    localStorage.removeItem('spliteasy_token');
    localStorage.removeItem('spliteasy_user');
    setToken('');
    setCurrentUser(null);
    setGroups([]);
    setActiveGroup(null);
    setExpenses([]);
    setSettlements(null);
  }, []);

  // Helper for authenticated requests with auto-logout on 401
  const authFetch = useCallback(
    async (url, options = {}) => {
      const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      };

      const res = await fetch(url, { ...options, headers });
      if (res.status === 401) {
        handleLogout();
        throw new Error('Session expired. Please log in again.');
      }
      return res;
    },
    [token, handleLogout]
  );

  // Verify stored token on startup so logged-out/invalid sessions always return to login
  useEffect(() => {
    let cancelled = false;
    async function verifyToken() {
      if (!token) {
        setVerifyingSession(false);
        return;
      }
      try {
        setVerifyingSession(true);
        const res = await fetch(`${API_BASE}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          if (!cancelled) handleLogout();
          return;
        }
        if (res.ok) {
          const userData = await res.json();
          if (!cancelled) {
            setCurrentUser(userData);
            localStorage.setItem('spliteasy_user', JSON.stringify(userData));
          }
        }
      } catch {
        // Keep token if backend is temporarily unreachable; group fetch will show offline error
      } finally {
        if (!cancelled) setVerifyingSession(false);
      }
    }
    verifyToken();
    return () => {
      cancelled = true;
    };
  }, [token, handleLogout]);

  // --- 1. AUTH HANDLERS ---
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    try {
      const endpoint =
        authMode === 'login' ? `${API_BASE}/auth/login` : `${API_BASE}/auth/register`;
      const body =
        authMode === 'login'
          ? { email: authEmail, password: authPassword }
          : { name: authName, email: authEmail, password: authPassword };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed');
        return;
      }

      localStorage.setItem('spliteasy_token', data.token);
      localStorage.setItem('spliteasy_user', JSON.stringify(data.user));
      setToken(data.token);
      setCurrentUser(data.user);
      setAuthPassword('');
      setAuthError('');
    } catch (err) {
      setAuthError(
        'Cannot reach the server. Please wait a moment if the backend is waking up, then try again.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const fillDemoAccount = (accType) => {
    if (accType === 'aryaa') {
      setAuthEmail('aryaa@example.com');
      setAuthPassword('password123');
      setAuthName('Aryaa Bhadane');
    } else {
      setAuthEmail('bob@example.com');
      setAuthPassword('password456');
      setAuthName('Bob Smith');
    }
  };

  // --- 2. FETCH GROUPS ---
  const fetchGroups = useCallback(async () => {
    if (!token) return;
    try {
      setGroupsLoading(true);
      setGroupsError('');
      const res = await authFetch(`${API_BASE}/groups`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to load your groups');
      }
      const data = await res.json();
      setGroups(data);
    } catch (err) {
      setGroupsError(err.message || 'Unable to connect to server');
    } finally {
      setGroupsLoading(false);
    }
  }, [token, authFetch]);

  useEffect(() => {
    if (token && !verifyingSession) {
      fetchGroups();
    }
  }, [token, verifyingSession, fetchGroups]);

  // --- 3. CREATE & DELETE GROUP ---
  const handleAddMemberSlot = () => {
    if (memberInputs.length < 6) {
      setMemberInputs([...memberInputs, '']);
    }
  };

  const handleMemberChange = (index, value) => {
    const updated = [...memberInputs];
    updated[index] = value;
    setMemberInputs(updated);
  };

  const handleRemoveMemberSlot = (index) => {
    if (memberInputs.length > 2) {
      setMemberInputs(memberInputs.filter((_, i) => i !== index));
    }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    setCreateGroupError('');

    const cleanedMembers = memberInputs.map((m) => m.trim()).filter(Boolean);
    if (!newGroupName.trim()) {
      setCreateGroupError('Group name is required.');
      return;
    }
    if (cleanedMembers.length < 2 || cleanedMembers.length > 6) {
      setCreateGroupError('A group must have between 2 and 6 members.');
      return;
    }

    try {
      setCreatingGroup(true);
      const res = await authFetch(`${API_BASE}/groups`, {
        method: 'POST',
        body: JSON.stringify({
          name: newGroupName.trim(),
          members: cleanedMembers,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setCreateGroupError(data.error || 'Failed to create group');
        return;
      }

      setGroups([data, ...groups]);
      setNewGroupName('');
      setMemberInputs(['Aman', 'Riya', 'Karan']);
    } catch (err) {
      setCreateGroupError(err.message);
    } finally {
      setCreatingGroup(false);
    }
  };

  const handleDeleteGroup = async (groupId, e) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this group and all its expenses?')) {
      return;
    }

    try {
      setGroupsError('');
      const res = await authFetch(`${API_BASE}/groups/${groupId}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to delete group');
      }
      setGroups(groups.filter((g) => g._id !== groupId));
      if (activeGroup && activeGroup._id === groupId) {
        setActiveGroup(null);
      }
    } catch (err) {
      setGroupsError(err.message);
    }
  };

  // --- 4. FETCH SETTLEMENTS & OPEN GROUP ---
  const fetchSettlements = useCallback(
    async (groupId) => {
      if (!groupId) return;
      try {
        setSettlementsLoading(true);
        setSettlementsError('');
        const res = await authFetch(`${API_BASE}/groups/${groupId}/settlements`);
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || 'Failed to load settlement plan');
        }
        const data = await res.json();
        setSettlements(data);
      } catch (err) {
        setSettlementsError(err.message);
      } finally {
        setSettlementsLoading(false);
      }
    },
    [authFetch]
  );

  const handleOpenGroup = async (group) => {
    setActiveGroup(group);
    setPaidBy(group.members[0] || '');
    setSharedBy(group.members);
    setCustomSplit(false);
    setAddExpenseError('');
    setExpenseError('');
    setSettlements(null);
    setSettlementsError('');

    try {
      setExpensesLoading(true);
      setSettlementsLoading(true);
      const [expRes, setRes] = await Promise.all([
        authFetch(`${API_BASE}/groups/${group._id}/expenses`),
        authFetch(`${API_BASE}/groups/${group._id}/settlements`),
      ]);

      if (expRes.ok) {
        setExpenses(await expRes.json());
      } else {
        const err = await expRes.json().catch(() => ({}));
        setExpenseError(err.error || 'Failed to load expenses');
      }

      if (setRes.ok) {
        setSettlements(await setRes.json());
      } else {
        const err = await setRes.json().catch(() => ({}));
        setSettlementsError(err.error || 'Failed to calculate settlements');
      }
    } catch (err) {
      setExpenseError(err.message);
    } finally {
      setExpensesLoading(false);
      setSettlementsLoading(false);
    }
  };

  const handleSeedSampleGroup = async () => {
    try {
      setSeedingSample(true);
      setGroupsError('');
      const res = await authFetch(`${API_BASE}/groups`, {
        method: 'POST',
        body: JSON.stringify({
          name: 'Goa Vacation 🏖️',
          members: ['Aman', 'Riya', 'Karan'],
        }),
      });

      const groupData = await res.json();
      if (!res.ok) {
        throw new Error(groupData.error || 'Failed to seed sample group');
      }

      await authFetch(`${API_BASE}/groups/${groupData._id}/expenses`, {
        method: 'POST',
        body: JSON.stringify({
          description: 'Beach Shack Dinner',
          amount: 900,
          paidBy: 'Aman',
          sharedBy: ['Aman', 'Riya', 'Karan'],
        }),
      });

      await authFetch(`${API_BASE}/groups/${groupData._id}/expenses`, {
        method: 'POST',
        body: JSON.stringify({
          description: 'Snacks & Beverages',
          amount: 300,
          paidBy: 'Riya',
          sharedBy: ['Aman', 'Riya', 'Karan'],
        }),
      });

      setGroups((prev) => [groupData, ...prev]);
      await handleOpenGroup(groupData);
    } catch (err) {
      setGroupsError(err.message);
    } finally {
      setSeedingSample(false);
    }
  };

  // --- 5. EXPENSE CRUD + SETTLEMENT REFRESH ---
  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!activeGroup) return;
    setAddExpenseError('');

    const parsedAmt = parseFloat(amount);
    if (!description.trim()) {
      setAddExpenseError('Please enter an expense description.');
      return;
    }
    if (isNaN(parsedAmt) || parsedAmt <= 0) {
      setAddExpenseError('Please enter a valid amount greater than 0.');
      return;
    }

    try {
      setAddingExpense(true);
      const res = await authFetch(`${API_BASE}/groups/${activeGroup._id}/expenses`, {
        method: 'POST',
        body: JSON.stringify({
          description: description.trim(),
          amount: parsedAmt,
          paidBy,
          sharedBy: customSplit ? sharedBy : activeGroup.members,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setAddExpenseError(data.error || 'Failed to add expense');
        return;
      }

      setExpenses((prev) => [data, ...prev]);
      setDescription('');
      setAmount('');
      fetchSettlements(activeGroup._id);
    } catch (err) {
      setAddExpenseError(err.message);
    } finally {
      setAddingExpense(false);
    }
  };

  const handleDeleteExpense = async (expenseId) => {
    if (!activeGroup) return;
    try {
      setExpenseError('');
      const res = await authFetch(`${API_BASE}/groups/${activeGroup._id}/expenses/${expenseId}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to delete expense');
      }
      setExpenses((prev) => prev.filter((e) => e._id !== expenseId));
      fetchSettlements(activeGroup._id);
    } catch (err) {
      setExpenseError(err.message);
    }
  };

  const startEditExpense = (expense) => {
    setEditingExpense(expense);
    setEditDesc(expense.description);
    setEditAmount(expense.amount.toString());
    setEditPaidBy(expense.paidBy);
    setEditError('');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!activeGroup || !editingExpense) return;
    setEditError('');

    const parsedAmt = parseFloat(editAmount);
    if (!editDesc.trim()) {
      setEditError('Description cannot be empty.');
      return;
    }
    if (isNaN(parsedAmt) || parsedAmt <= 0) {
      setEditError('Amount must be greater than 0.');
      return;
    }

    try {
      setSavingEdit(true);
      const res = await authFetch(
        `${API_BASE}/groups/${activeGroup._id}/expenses/${editingExpense._id}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            description: editDesc.trim(),
            amount: parsedAmt,
            paidBy: editPaidBy,
          }),
        }
      );

      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error || 'Failed to update expense');
        return;
      }

      setExpenses((prev) => prev.map((e) => (e._id === editingExpense._id ? data : e)));
      setEditingExpense(null);
      fetchSettlements(activeGroup._id);
    } catch (err) {
      setEditError(err.message);
    } finally {
      setSavingEdit(false);
    }
  };

  // Stretch goal: Toggle "Mark as paid" on a settlement payment
  const handleToggleMarkPaid = async (payment) => {
    if (!activeGroup) return;
    const key = `${payment.from}::${payment.to}::${payment.amount}`;
    try {
      setTogglingPaymentKey(key);
      setSettlementsError('');
      const res = await authFetch(`${API_BASE}/groups/${activeGroup._id}/settlements/mark-paid`, {
        method: 'POST',
        body: JSON.stringify({
          from: payment.from,
          to: payment.to,
          amount: payment.amount,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update payment status');
      }
      setSettlements((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          payments: prev.payments.map((p) =>
            p.from === payment.from && p.to === payment.to && p.amount === payment.amount
              ? { ...p, isPaid: data.isPaid }
              : p
          ),
        };
      });
    } catch (err) {
      setSettlementsError(err.message);
    } finally {
      setTogglingPaymentKey('');
    }
  };

  const toggleSplitter = (name) => {
    if (sharedBy.includes(name)) {
      if (sharedBy.length > 1) {
        setSharedBy(sharedBy.filter((n) => n !== name));
      }
    } else {
      setSharedBy([...sharedBy, name]);
    }
  };

  // --- 6. BALANCES & TOTALS ---
  const { totalSpent, equalShare, balances } = useMemo(() => {
    if (settlements && Array.isArray(settlements.balances)) {
      return {
        totalSpent: settlements.total,
        equalShare: settlements.sharePerPerson,
        balances: settlements.balances.map((b) => ({
          name: b.name,
          paid: b.paid,
          share: b.share,
          net: b.balance,
        })),
      };
    }

    if (!activeGroup) return { totalSpent: 0, equalShare: 0, balances: [] };

    const total = expenses.reduce((sum, e) => sum + e.amount, 0);
    const numMembers = activeGroup.members.length || 1;
    const share = total / numMembers;

    const list = activeGroup.members.map((memberName) => {
      const paid = expenses
        .filter((e) => e.paidBy === memberName)
        .reduce((sum, e) => sum + e.amount, 0);

      const owes = expenses.reduce((sum, e) => {
        const splitList = e.sharedBy && e.sharedBy.length > 0 ? e.sharedBy : activeGroup.members;
        if (splitList.includes(memberName)) {
          return sum + e.amount / splitList.length;
        }
        return sum;
      }, 0);

      return {
        name: memberName,
        paid: Math.round(paid * 100) / 100,
        share: Math.round(owes * 100) / 100,
        net: Math.round((paid - owes) * 100) / 100,
      };
    });

    return {
      totalSpent: Math.round(total * 100) / 100,
      equalShare: Math.round(share * 100) / 100,
      balances: list,
    };
  }, [activeGroup, expenses, settlements]);

  // Helper to format amounts cleanly (e.g. 400 or 33.33)
  const formatAmount = (val) => {
    const num = Math.round(Number(val) * 100) / 100;
    return Number.isInteger(num) ? num.toString() : num.toFixed(2);
  };

  if (verifyingSession) {
    return (
      <div className="container" style={{ maxWidth: '440px', marginTop: '5rem', textAlign: 'center' }}>
        <RefreshCw size={28} className="spin" color="var(--primary)" />
        <p style={{ marginTop: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
          Checking your session...
        </p>
      </div>
    );
  }

  // ==========================================
  // VIEW 1: AUTHENTICATION SCREEN (LOGIN / REGISTER)
  // ==========================================
  if (!token) {
    return (
      <div className="container" style={{ maxWidth: '440px', marginTop: '3rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <div
            className="logo-icon"
            style={{ margin: '0 auto 0.75rem', width: '52px', height: '52px', fontSize: '1.8rem' }}
          >
            <Coins size={30} />
          </div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 800 }}>SplitEasy</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Split expenses, settle up &amp; stay even
          </p>
        </div>

        <div className="card" style={{ padding: '1.75rem' }}>
          <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', marginBottom: '1.5rem' }}>
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setAuthError('');
              }}
              style={{
                flex: 1,
                padding: '0.6rem',
                background: 'none',
                border: 'none',
                borderBottom: authMode === 'login' ? '2px solid var(--primary)' : '2px solid transparent',
                fontWeight: authMode === 'login' ? 700 : 500,
                color: authMode === 'login' ? 'var(--primary)' : 'var(--text-muted)',
                cursor: 'pointer',
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setAuthError('');
              }}
              style={{
                flex: 1,
                padding: '0.6rem',
                background: 'none',
                border: 'none',
                borderBottom: authMode === 'register' ? '2px solid var(--primary)' : '2px solid transparent',
                fontWeight: authMode === 'register' ? 700 : 500,
                color: authMode === 'register' ? 'var(--primary)' : 'var(--text-muted)',
                cursor: 'pointer',
              }}
            >
              Create Account
            </button>
          </div>

          {authError && (
            <div
              className="alert-box"
              style={{ background: '#fee2e2', borderColor: '#fca5a5', color: '#991b1b', marginBottom: '1rem' }}
            >
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <div style={{ fontSize: '0.85rem' }}>{authError}</div>
            </div>
          )}

          <form onSubmit={handleAuthSubmit}>
            {authMode === 'register' && (
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Aryaa Bhadane"
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  className="input-text"
                  style={{ width: '100%' }}
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                type="email"
                placeholder="name@example.com"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                className="input-text"
                style={{ width: '100%' }}
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: '1.25rem' }}>
              <label className="form-label">Password</label>
              <input
                type="password"
                placeholder="Minimum 6 characters"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                className="input-text"
                style={{ width: '100%' }}
                minLength={6}
                required
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="btn-primary"
              style={{ width: '100%', padding: '0.75rem', fontSize: '0.95rem' }}
            >
              {authLoading ? 'Please wait...' : authMode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          <div
            style={{
              marginTop: '1.5rem',
              borderTop: '1px solid var(--border-color)',
              paddingTop: '1rem',
              textAlign: 'center',
            }}
          >
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Quick Demo Logins:</span>
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', marginTop: '0.5rem' }}>
              <button type="button" onClick={() => fillDemoAccount('aryaa')} className="btn-demo">
                Aryaa (User 1)
              </button>
              <button type="button" onClick={() => fillDemoAccount('bob')} className="btn-demo">
                Bob (User 2)
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW 2: LOGGED IN USER EXPERIENCE
  // ==========================================
  return (
    <div className="container">
      {/* Top Navbar */}
      <header className="app-header" style={{ marginBottom: '1.5rem' }}>
        <div className="brand-wrapper">
          <div className="logo-area">
            <div className="logo-icon">
              <Coins size={24} />
            </div>
            <div>
              <h1 className="logo-title">SplitEasy</h1>
              <p className="logo-subtitle">Private Groups &amp; Smart Settle Up</p>
            </div>
          </div>

          {/* User profile & Logout */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.88rem' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'var(--primary-light)',
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                }}
              >
                {currentUser?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div>
                <div style={{ fontWeight: 700 }}>{currentUser?.name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{currentUser?.email}</div>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="btn-secondary"
              style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--danger)' }}
              title="Logout"
            >
              <LogOut size={15} />
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* ==================================================== */}
      {/* SUB-VIEW A: GROUPS DASHBOARD (When no active group)  */}
      {/* ==================================================== */}
      {!activeGroup ? (
        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.25rem',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <div>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>My Private Groups ({groups.length})</h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Only visible to you. Open a group to add expenses and settle up.
              </p>
            </div>

            <button
              onClick={handleSeedSampleGroup}
              disabled={seedingSample}
              className="btn-demo"
              style={{ background: '#eef2ff', borderColor: 'var(--primary)', color: 'var(--primary)' }}
            >
              <Sparkles size={14} style={{ marginRight: '4px' }} />
              {seedingSample ? 'Creating Goa Vacation...' : 'Quick Seed "Goa Vacation"'}
            </button>
          </div>

          {groupsError && (
            <div
              className="alert-box"
              style={{ background: '#fee2e2', borderColor: '#fca5a5', color: '#991b1b' }}
            >
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <div style={{ flex: 1 }}>{groupsError}</div>
              <button onClick={fetchGroups} className="btn-secondary" style={{ padding: '0.25rem 0.6rem' }}>
                Retry
              </button>
            </div>
          )}

          <div className="app-grid">
            {/* Create Group Form */}
            <section className="card">
              <div className="card-title">
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <FolderPlus size={18} color="var(--primary)" />
                  Create a New Group
                </span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>2 to 6 Members</span>
              </div>

              <form onSubmit={handleCreateGroup}>
                <div className="form-group">
                  <label className="form-label">Group Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Goa Trip, Flat Rent, Weekend Party"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    className="input-text"
                    style={{ width: '100%' }}
                    required
                  />
                </div>

                <div className="form-group">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '0.35rem',
                    }}
                  >
                    <label className="form-label" style={{ marginBottom: 0 }}>
                      Group Members ({memberInputs.length}/6)
                    </label>
                    {memberInputs.length < 6 && (
                      <button
                        type="button"
                        onClick={handleAddMemberSlot}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--primary)',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        + Add Member
                      </button>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    {memberInputs.map((member, idx) => (
                      <div key={idx} style={{ display: 'flex', gap: '0.4rem' }}>
                        <input
                          type="text"
                          placeholder={`Member #${idx + 1}`}
                          value={member}
                          onChange={(e) => handleMemberChange(idx, e.target.value)}
                          className="input-text"
                          style={{ flex: 1 }}
                          required
                        />
                        {memberInputs.length > 2 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveMemberSlot(idx)}
                            className="btn-delete"
                            title="Remove member slot"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {createGroupError && (
                  <p style={{ color: 'var(--danger)', fontSize: '0.8rem', marginBottom: '0.75rem' }}>
                    {createGroupError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={creatingGroup}
                  className="btn-primary"
                  style={{ width: '100%', marginTop: '0.5rem' }}
                >
                  <PlusCircle size={16} />
                  {creatingGroup ? 'Creating...' : 'Create Group'}
                </button>
              </form>
            </section>

            {/* List of Existing Groups */}
            <section className="card">
              <div className="card-title">
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Layers size={18} color="var(--primary)" />
                  Your Groups
                </span>
                <button
                  onClick={fetchGroups}
                  className="btn-secondary"
                  style={{ padding: '0.25rem 0.55rem' }}
                  title="Refresh groups"
                >
                  <RefreshCw size={13} className={groupsLoading ? 'spin' : ''} />
                </button>
              </div>

              {groupsLoading && groups.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                  Loading your groups...
                </div>
              ) : groups.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">📁</div>
                  <p style={{ fontWeight: 600 }}>No groups found</p>
                  <p style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>
                    Create your first group on the left to start adding expenses!
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {groups.map((g) => (
                    <div
                      key={g._id}
                      onClick={() => handleOpenGroup(g)}
                      style={{
                        padding: '1rem',
                        border: '1px solid var(--border-color)',
                        borderRadius: 'var(--radius-md)',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        background: 'white',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--primary)')}
                      onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border-color)')}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)' }}>
                            {g.name}
                          </h3>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                            Created: {new Date(g.createdAt).toLocaleDateString()}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => handleDeleteGroup(g._id, e)}
                          className="btn-delete"
                          title="Delete group"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>

                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
                        {g.members.map((m) => (
                          <span
                            key={m}
                            style={{
                              background: 'var(--bg-primary)',
                              border: '1px solid var(--border-color)',
                              padding: '2px 8px',
                              borderRadius: '9999px',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                            }}
                          >
                            {m}
                          </span>
                        ))}
                      </div>

                      <div style={{ marginTop: '0.75rem', textAlign: 'right' }}>
                        <span style={{ color: 'var(--primary)', fontSize: '0.8rem', fontWeight: 700 }}>
                          Open Group &amp; Settle Up &rarr;
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      ) : (
        /* ==================================================== */
        /* SUB-VIEW B: INSIDE ACTIVE GROUP EXPENSES + SETTLE UP */
        /* ==================================================== */
        <div>
          {/* Back button & Group Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '1.25rem',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <button
              onClick={() => setActiveGroup(null)}
              className="btn-secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}
            >
              <ArrowLeft size={16} /> Back to All Groups
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Active Group:</span>
              <strong style={{ fontSize: '1.15rem', color: 'var(--primary)' }}>{activeGroup.name}</strong>
            </div>
          </div>

          {expenseError && (
            <div
              className="alert-box"
              style={{ background: '#fee2e2', borderColor: '#fca5a5', color: '#991b1b' }}
            >
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <div style={{ flex: 1 }}>{expenseError}</div>
              <button
                onClick={() => handleOpenGroup(activeGroup)}
                className="btn-secondary"
                style={{ padding: '0.25rem 0.6rem' }}
              >
                Retry
              </button>
            </div>
          )}

          <div className="app-grid">
            {/* Left: Members overview & Add Expense Form */}
            <div>
              {/* Group Members Pill Box */}
              <section className="card">
                <div className="card-title">
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Users size={18} color="var(--primary)" />
                    Group Members ({activeGroup.members.length})
                  </span>
                </div>
                <div className="members-list">
                  {activeGroup.members.map((person) => (
                    <div key={person} className="member-pill">
                      <span className="member-avatar">{person.charAt(0).toUpperCase()}</span>
                      <span>{person}</span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Add Expense Form */}
              <section className="card">
                <div className="card-title">
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Receipt size={18} color="var(--primary)" />
                    Add Expense to {activeGroup.name}
                  </span>
                </div>

                <form onSubmit={handleAddExpense}>
                  <div className="form-group">
                    <label className="form-label">Expense Description</label>
                    <input
                      type="text"
                      placeholder="e.g. Dinner, Snacks, Uber, Resort"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="input-text"
                      style={{ width: '100%' }}
                      disabled={addingExpense}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Amount (₹)</label>
                    <input
                      type="number"
                      placeholder="0.00"
                      min="0.01"
                      step="any"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="input-text"
                      style={{ width: '100%' }}
                      disabled={addingExpense}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Paid By</label>
                    <select
                      value={paidBy}
                      onChange={(e) => setPaidBy(e.target.value)}
                      className="select-box"
                      disabled={addingExpense}
                    >
                      {activeGroup.members.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Stretch Goal: Custom split selection */}
                  <div className="stretch-box">
                    <div className="stretch-header">
                      <span style={{ fontSize: '0.8rem', fontWeight: '700' }}>Who Shares This?</span>
                      <span className="stretch-badge">Stretch Goal</span>
                    </div>
                    <div className="split-checkboxes">
                      {activeGroup.members.map((p) => {
                        const isSelected = sharedBy.includes(p);
                        return (
                          <span
                            key={p}
                            onClick={() => {
                              setCustomSplit(true);
                              toggleSplitter(p);
                            }}
                            className={`split-chip ${isSelected ? 'selected' : ''}`}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              readOnly
                              style={{ pointerEvents: 'none' }}
                            />
                            {p}
                          </span>
                        );
                      })}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                      <button
                        type="button"
                        onClick={() => {
                          setSharedBy(activeGroup.members);
                          setCustomSplit(false);
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--primary)',
                          fontSize: '0.72rem',
                          cursor: 'pointer',
                          fontWeight: 600,
                        }}
                      >
                        Reset to Everyone
                      </button>
                    </div>
                  </div>

                  {addExpenseError && (
                    <p style={{ color: 'var(--danger)', fontSize: '0.8rem', marginBottom: '0.75rem' }}>
                      {addExpenseError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={addingExpense}
                    className="btn-primary"
                    style={{ width: '100%' }}
                  >
                    <PlusCircle size={16} />
                    {addingExpense ? 'Saving...' : 'Save Expense'}
                  </button>
                </form>
              </section>
            </div>

            {/* Right: Metrics, Settle Up, Balances, & History */}
            <div>
              {/* Metrics */}
              <div className="metrics-grid">
                <div className="metric-card">
                  <div className="metric-icon">
                    <Wallet size={24} />
                  </div>
                  <div>
                    <div className="metric-label">Group Spent</div>
                    <div className="metric-value">₹{totalSpent.toFixed(2)}</div>
                  </div>
                </div>

                <div className="metric-card">
                  <div className="metric-icon" style={{ background: '#fef3c7', color: '#b45309' }}>
                    <Users size={24} />
                  </div>
                  <div>
                    <div className="metric-label">Equal Share / Member</div>
                    <div className="metric-value">₹{equalShare.toFixed(2)}</div>
                  </div>
                </div>
              </div>

              {/* WEEK 4: SETTLE UP SECTION */}
              <section className="card" aria-label="Settle Up">
                <div className="card-title">
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Handshake size={18} color="var(--primary)" />
                    Settle Up
                  </span>
                  <button
                    type="button"
                    onClick={() => fetchSettlements(activeGroup._id)}
                    className="btn-secondary"
                    style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}
                    title="Recalculate settlements"
                  >
                    <RefreshCw size={12} className={settlementsLoading ? 'spin' : ''} />
                  </button>
                </div>

                {settlementsError && (
                  <div
                    className="alert-box"
                    style={{ background: '#fee2e2', borderColor: '#fca5a5', color: '#991b1b' }}
                  >
                    <AlertCircle size={16} style={{ flexShrink: 0 }} />
                    <span>{settlementsError}</span>
                  </div>
                )}

                {settlementsLoading && !settlements ? (
                  <div style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--text-muted)' }}>
                    Calculating who pays whom...
                  </div>
                ) : !settlements || settlements.payments.length === 0 ? (
                  <div className="all-settled-box">
                    <CheckCircle2 size={28} color="var(--success)" />
                    <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>All settled!</div>
                    <p style={{ fontSize: '0.84rem' }}>
                      Everyone in <strong>{activeGroup.name}</strong> is even — nothing left to pay.
                    </p>
                  </div>
                ) : (
                  <div className="settlement-list">
                    {settlements.payments.every((p) => p.isPaid) && (
                      <div className="all-settled-box" style={{ padding: '0.9rem 1rem', marginBottom: '0.25rem' }}>
                        <CheckCircle2 size={22} color="var(--success)" />
                        <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                          All payments marked as paid — All settled!
                        </div>
                      </div>
                    )}

                    {settlements.payments.map((payment) => {
                      const paymentKey = `${payment.from}::${payment.to}::${payment.amount}`;
                      const isToggling = togglingPaymentKey === paymentKey;

                      return (
                        <div
                          key={paymentKey}
                          className={`settlement-row ${payment.isPaid ? 'is-paid' : ''}`}
                        >
                          <div className={`settlement-sentence ${payment.isPaid ? 'paid-text' : ''}`}>
                            <strong>{payment.from}</strong> pays <strong>{payment.to}</strong>{' '}
                            <span className="settlement-amount-pill">₹{formatAmount(payment.amount)}</span>
                          </div>

                          <button
                            type="button"
                            disabled={isToggling}
                            onClick={() => handleToggleMarkPaid(payment)}
                            className={`btn-mark-paid ${payment.isPaid ? 'paid' : ''}`}
                          >
                            <Check size={14} />
                            {isToggling
                              ? 'Updating...'
                              : payment.isPaid
                              ? 'Paid'
                              : 'Mark as paid'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Balances View */}
              <section className="card">
                <div className="card-title">
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Wallet size={18} color="var(--primary)" />
                    Balance Breakdown
                  </span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Paid minus share
                  </span>
                </div>

                <div className="balances-list">
                  {balances.map((item) => {
                    const isPositive = item.net >= 0.01;
                    const isNegative = item.net <= -0.01;
                    const isSettled = !isPositive && !isNegative;

                    return (
                      <div key={item.name} className="balance-item">
                        <div className="balance-person">
                          <div className="person-avatar-lg">
                            {item.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="person-name">{item.name}</div>
                            <div className="person-paid-info">
                              Paid: <strong>₹{item.paid.toFixed(2)}</strong> • Share: ₹{item.share.toFixed(2)}
                            </div>
                          </div>
                        </div>

                        <div className="balance-status-badge">
                          {isPositive && (
                            <>
                              <span className="badge-tag owed">
                                <ArrowDownLeft size={12} style={{ marginRight: '3px' }} />
                                Is owed money
                              </span>
                              <span className="badge-amount positive">+₹{item.net.toFixed(2)}</span>
                            </>
                          )}

                          {isNegative && (
                            <>
                              <span className="badge-tag owes">
                                <ArrowUpRight size={12} style={{ marginRight: '3px' }} />
                                Owes money
                              </span>
                              <span className="badge-amount negative">-₹{Math.abs(item.net).toFixed(2)}</span>
                            </>
                          )}

                          {isSettled && (
                            <>
                              <span className="badge-tag settled">
                                <CheckCircle2 size={12} style={{ marginRight: '3px' }} />
                                Settled up
                              </span>
                              <span className="badge-amount neutral">₹0.00</span>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Expense History List */}
              <section className="card">
                <div className="card-title">
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Receipt size={18} color="var(--primary)" />
                    Expense History ({expenses.length})
                  </span>
                </div>

                {expensesLoading ? (
                  <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    Loading expenses...
                  </div>
                ) : expenses.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state-icon">🧾</div>
                    <p>No expenses recorded in this group yet.</p>
                    <p style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>
                      Add an expense using the form to see balances and settlements!
                    </p>
                  </div>
                ) : (
                  <div className="expense-items">
                    {expenses.map((expense) => {
                      const formattedDate = expense.date
                        ? new Date(expense.date).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'Recently';

                      return (
                        <div key={expense._id} className="expense-row">
                          <div className="expense-info">
                            <div className="expense-tag-icon">💸</div>
                            <div>
                              <div className="expense-desc">{expense.description}</div>
                              <div className="expense-meta">
                                <span>
                                  Paid by <span className="payer-highlight">{expense.paidBy}</span>
                                </span>
                                <span>•</span>
                                <span>Split: {expense.sharedBy?.join(', ') || 'All'}</span>
                                <span>•</span>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                  <Calendar size={12} />
                                  {formattedDate}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="expense-actions">
                            <div className="expense-amount">₹{expense.amount.toFixed(2)}</div>
                            <button
                              type="button"
                              onClick={() => startEditExpense(expense)}
                              className="btn-delete"
                              title="Edit expense (PUT)"
                              style={{ color: 'var(--primary)' }}
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteExpense(expense._id)}
                              className="btn-delete"
                              title="Delete expense"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
      )}

      {/* Edit Expense Modal (Stretch Goal) */}
      {editingExpense && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999,
            padding: '1rem',
          }}
        >
          <div
            style={{
              background: 'white',
              borderRadius: 'var(--radius-lg)',
              maxWidth: '450px',
              width: '100%',
              padding: '1.5rem',
              boxShadow: 'var(--shadow-lg)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Edit Expense</h3>
              <button
                onClick={() => setEditingExpense(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit}>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input
                  type="text"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="input-text"
                  style={{ width: '100%' }}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Amount (₹)</label>
                <input
                  type="number"
                  min="0.01"
                  step="any"
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                  className="input-text"
                  style={{ width: '100%' }}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Paid By</label>
                <select
                  value={editPaidBy}
                  onChange={(e) => setEditPaidBy(e.target.value)}
                  className="select-box"
                >
                  {activeGroup?.members.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              {editError && (
                <p style={{ color: 'var(--danger)', fontSize: '0.8rem', marginBottom: '0.75rem' }}>
                  {editError}
                </p>
              )}

              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setEditingExpense(null)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={savingEdit} className="btn-primary">
                  <Save size={15} />
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
