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
  LogOut,
  AlertCircle,
  Edit2,
  Calendar,
  ArrowLeft,
  FolderPlus,
  Layers,
  RefreshCw,
  Handshake,
  Check,
  Search,
  Sun,
  Moon,
  Menu,
  X,
  LayoutDashboard,
  Copy,
  Settings2,
  Compass,
  Building2,
  Home,
  Wine,
  FileText,
} from 'lucide-react';
import AuthView from './components/AuthView.jsx';
import { EditExpenseModal, EditGroupModal } from './components/Modals.jsx';

// Use VITE_API_URL in production (Vercel -> Render), or local Vite /api proxy in dev
const rawApiUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '');
const API_BASE = rawApiUrl ? `${rawApiUrl}/api` : '/api';

const GROUP_THEMES = [
  { id: 'trip', label: 'Goa Trip', Icon: Compass },
  { id: 'hostel', label: 'Hostel Room', Icon: Building2 },
  { id: 'rent', label: 'Flat Rent & Bills', Icon: Home },
  { id: 'party', label: 'Weekend Party', Icon: Wine },
];

function getGroupMeta(groupName = '') {
  const lower = groupName.toLowerCase();
  if (lower.includes('goa') || lower.includes('trip') || lower.includes('travel')) {
    return { Icon: Compass, tag: 'Trip' };
  }
  if (lower.includes('hostel') || lower.includes('room')) {
    return { Icon: Building2, tag: 'Hostel' };
  }
  if (lower.includes('rent') || lower.includes('flat') || lower.includes('bill')) {
    return { Icon: Home, tag: 'Bills' };
  }
  if (lower.includes('party') || lower.includes('weekend') || lower.includes('dinner')) {
    return { Icon: Wine, tag: 'Party' };
  }
  return { Icon: Layers, tag: 'Group' };
}

export default function App() {
  // --- DARK / LIGHT THEME STATE (Dark Mode default) ---
  const [themeMode, setThemeMode] = useState(
    () => localStorage.getItem('spliteasy_theme') || 'dark'
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', themeMode);
    localStorage.setItem('spliteasy_theme', themeMode);
  }, [themeMode]);

  const toggleThemeMode = () => {
    setThemeMode((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // --- LAYOUT & NAVIGATION STATE ---
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'settle' | 'balances' | 'expenses'
  const [copiedSummary, setCopiedSummary] = useState(false);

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
  const [verifyingSession, setVerifyingSession] = useState(
    Boolean(localStorage.getItem('spliteasy_token'))
  );

  const [authMode, setAuthMode] = useState('login');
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

  // Create Group Form (with Week 1 Theme quick-picks)
  const [selectedThemeId, setSelectedThemeId] = useState('trip');
  const [newGroupName, setNewGroupName] = useState('');
  const [memberInputs, setMemberInputs] = useState(['Aman', 'Riya', 'Karan']);
  const [createGroupError, setCreateGroupError] = useState('');
  const [creatingGroup, setCreatingGroup] = useState(false);

  // Edit Group Modal (Week 3 optional stretch goal)
  const [editingGroup, setEditingGroup] = useState(null);
  const [editGroupName, setEditGroupName] = useState('');
  const [editGroupMembers, setEditGroupMembers] = useState([]);
  const [editGroupError, setEditGroupError] = useState('');
  const [savingGroup, setSavingGroup] = useState(false);

  // --- EXPENSES & SETTLEMENTS STATE ---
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

  // Edit Expense Modal (Week 2/3/4 Stretch Goal)
  const [editingExpense, setEditingExpense] = useState(null);
  const [editDesc, setEditDesc] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editPaidBy, setEditPaidBy] = useState('');
  const [editError, setEditError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // --- LOGOUT & AUTH FETCH ---
  const handleLogout = useCallback(() => {
    localStorage.removeItem('spliteasy_token');
    localStorage.removeItem('spliteasy_user');
    setToken('');
    setCurrentUser(null);
    setGroups([]);
    setActiveGroup(null);
    setExpenses([]);
    setSettlements(null);
    setSearchQuery('');
    setMobileMenuOpen(false);
  }, []);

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

  // Verify stored token on startup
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
        // Offline / waking up handled by group fetch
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
    } catch {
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

  // --- 3. CREATE, EDIT & DELETE GROUP ---
  const handleSelectThemePreset = (preset) => {
    setSelectedThemeId(preset.id);
    const themeNames = GROUP_THEMES.map((t) => t.label);
    if (!newGroupName.trim() || themeNames.includes(newGroupName.trim())) {
      setNewGroupName(preset.label);
    }
  };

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

      setGroups((prev) => [data, ...prev]);
      setNewGroupName('');
      setMemberInputs(['Aman', 'Riya', 'Karan']);
    } catch (err) {
      setCreateGroupError(err.message);
    } finally {
      setCreatingGroup(false);
    }
  };

  const openEditGroupModal = (group, e) => {
    e?.stopPropagation();
    setEditingGroup(group);
    setEditGroupName(group.name);
    setEditGroupMembers([...group.members]);
    setEditGroupError('');
  };

  const handleSaveGroupEdit = async (e) => {
    e.preventDefault();
    if (!editingGroup) return;
    setEditGroupError('');

    const cleaned = editGroupMembers.map((m) => m.trim()).filter(Boolean);
    if (!editGroupName.trim()) {
      setEditGroupError('Group name cannot be empty.');
      return;
    }
    if (cleaned.length < 2 || cleaned.length > 6) {
      setEditGroupError('A group must have between 2 and 6 members.');
      return;
    }
    const unique = new Set(cleaned.map((m) => m.toLowerCase()));
    if (unique.size !== cleaned.length) {
      setEditGroupError('Member names must be unique.');
      return;
    }

    try {
      setSavingGroup(true);
      const res = await authFetch(`${API_BASE}/groups/${editingGroup._id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: editGroupName.trim(),
          members: cleaned,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEditGroupError(data.error || 'Failed to update group');
        return;
      }

      setGroups((prev) => prev.map((g) => (g._id === data._id ? data : g)));
      if (activeGroup && activeGroup._id === data._id) {
        setActiveGroup(data);
        setPaidBy((prev) => (data.members.includes(prev) ? prev : data.members[0] || ''));
        setSharedBy(data.members);
        fetchSettlements(data._id);
      }
      setEditingGroup(null);
    } catch (err) {
      setEditGroupError(err.message);
    } finally {
      setSavingGroup(false);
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
      setGroups((prev) => prev.filter((g) => g._id !== groupId));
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

  const handleOpenGroup = async (group, targetTab = 'all') => {
    setActiveGroup(group);
    setActiveTab(targetTab);
    setSearchQuery('');
    setMobileMenuOpen(false);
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
      setMobileMenuOpen(false);
      const res = await authFetch(`${API_BASE}/groups`, {
        method: 'POST',
        body: JSON.stringify({
          name: 'Goa Vacation',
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

  // --- 6. DERIVED BALANCES, FILTERS & INSIGHT SUMMARY ---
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
        const splitList =
          e.sharedBy && e.sharedBy.length > 0 ? e.sharedBy : activeGroup.members;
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

  const formatAmount = (val) => {
    const num = Math.round(Number(val) * 100) / 100;
    return Number.isInteger(num) ? num.toString() : num.toFixed(2);
  };

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.members.some((m) => m.toLowerCase().includes(q))
    );
  }, [groups, searchQuery]);

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return expenses;
    return expenses.filter(
      (e) =>
        e.description.toLowerCase().includes(q) ||
        e.paidBy.toLowerCase().includes(q) ||
        (e.sharedBy || []).some((m) => m.toLowerCase().includes(q))
    );
  }, [expenses, searchQuery]);

  const pendingPaymentsCount = useMemo(() => {
    if (!settlements?.payments) return 0;
    return settlements.payments.filter((p) => !p.isPaid).length;
  }, [settlements]);

  const insightSummary = useMemo(() => {
    if (!activeGroup) return '';
    if (expenses.length === 0) {
      return `Add your first expense in ${activeGroup.name} to compute per-member balances and the minimal settlement plan.`;
    }
    const topCreditor = [...balances].sort((a, b) => b.net - a.net)[0];
    const totalPayments = settlements?.payments?.length || 0;
    if (totalPayments === 0) {
      return `Everyone in ${activeGroup.name} is balanced across ₹${formatAmount(
        totalSpent
      )} spent — no transfers required.`;
    }
    return `Total spend is ₹${formatAmount(totalSpent)} (₹${formatAmount(
      equalShare
    )} avg share). ${
      topCreditor && topCreditor.net > 0
        ? `${topCreditor.name} is owed the most (+₹${formatAmount(topCreditor.net)}). `
        : ''
    }Settlement requires ${totalPayments} transfer${totalPayments > 1 ? 's' : ''}.`;
  }, [activeGroup, expenses.length, balances, settlements, totalSpent, equalShare]);

  const handleCopySummary = async () => {
    if (!activeGroup) return;
    const lines = [
      `SplitEasy Summary — ${activeGroup.name}`,
      `Total Spent: ₹${formatAmount(totalSpent)} | Share/Member: ₹${formatAmount(equalShare)}`,
      '',
      'Settle Up Plan:',
      ...(settlements?.payments?.length
        ? settlements.payments.map(
            (p) =>
              `- ${p.from} pays ${p.to} ₹${formatAmount(p.amount)}${p.isPaid ? ' (Paid)' : ''}`
          )
        : ['- All settled! Nothing to pay.']),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  // --- LOADING SESSION SCREEN ---
  if (verifyingSession) {
    return (
      <div className="auth-page">
        <div style={{ textAlign: 'center' }}>
          <RefreshCw size={28} className="spin" color="var(--primary)" />
          <p style={{ marginTop: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            Verifying your SplitEasy session...
          </p>
        </div>
      </div>
    );
  }

  // --- VIEW 1: LOGIN / REGISTER SCREEN ---
  if (!token) {
    return (
      <AuthView
        themeMode={themeMode}
        onToggleTheme={toggleThemeMode}
        authMode={authMode}
        setAuthMode={setAuthMode}
        authName={authName}
        setAuthName={setAuthName}
        authEmail={authEmail}
        setAuthEmail={setAuthEmail}
        authPassword={authPassword}
        setAuthPassword={setAuthPassword}
        authError={authError}
        setAuthError={setAuthError}
        authLoading={authLoading}
        onSubmit={handleAuthSubmit}
        onFillDemo={fillDemoAccount}
      />
    );
  }

  const ActiveGroupIcon = activeGroup ? getGroupMeta(activeGroup.name).Icon : Layers;

  // --- VIEW 2: AUTHENTICATED MATTE CARBON & CHAMPAGNE DASHBOARD ---
  return (
    <div className="app-shell">
      {/* Mobile Sidebar Backdrop */}
      <div
        className={`sidebar-backdrop ${mobileMenuOpen ? 'open' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      />

      {/* LEFT SIDEBAR */}
      <aside className={`sidebar ${mobileMenuOpen ? 'open' : ''}`}>
        <div>
          <div className="sidebar-brand">
            <div className="brand-left">
              <div className="logo-icon">
                <Wallet size={19} />
              </div>
              <div className="logo-title">SplitEasy</div>
            </div>
            <button
              type="button"
              className="btn-icon mobile-menu-btn"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close sidebar"
            >
              <X size={18} />
            </button>
          </div>

          <div className="sidebar-section-label">Workspace</div>
          <nav className="sidebar-nav">
            <button
              type="button"
              onClick={() => {
                setActiveGroup(null);
                setSearchQuery('');
                setMobileMenuOpen(false);
              }}
              className={`nav-item ${!activeGroup ? 'active' : ''}`}
            >
              <span className="nav-item-left">
                <LayoutDashboard size={17} />
                <span>Groups Dashboard</span>
              </span>
              <span className="nav-count-pill">{groups.length}</span>
            </button>

            <button
              type="button"
              disabled={!activeGroup && groups.length === 0}
              onClick={() => {
                if (activeGroup) {
                  setActiveTab('all');
                  setMobileMenuOpen(false);
                } else if (groups.length > 0) {
                  handleOpenGroup(groups[0], 'all');
                }
              }}
              className={`nav-item ${
                activeGroup && (activeTab === 'all' || activeTab === 'expenses') ? 'active' : ''
              }`}
            >
              <span className="nav-item-left">
                <Receipt size={17} />
                <span>Expenses</span>
              </span>
              {activeGroup && <span className="nav-count-pill">{expenses.length}</span>}
            </button>

            <button
              type="button"
              disabled={!activeGroup && groups.length === 0}
              onClick={() => {
                if (activeGroup) {
                  setActiveTab('settle');
                  setMobileMenuOpen(false);
                } else if (groups.length > 0) {
                  handleOpenGroup(groups[0], 'settle');
                }
              }}
              className={`nav-item ${activeGroup && activeTab === 'settle' ? 'active' : ''}`}
            >
              <span className="nav-item-left">
                <Handshake size={17} />
                <span>Settle Up</span>
              </span>
              {activeGroup && settlements?.payments && (
                <span className="nav-count-pill">{pendingPaymentsCount}</span>
              )}
            </button>

            <button
              type="button"
              disabled={!activeGroup && groups.length === 0}
              onClick={() => {
                if (activeGroup) {
                  setActiveTab('balances');
                  setMobileMenuOpen(false);
                } else if (groups.length > 0) {
                  handleOpenGroup(groups[0], 'balances');
                }
              }}
              className={`nav-item ${activeGroup && activeTab === 'balances' ? 'active' : ''}`}
            >
              <span className="nav-item-left">
                <Wallet size={17} />
                <span>Balances</span>
              </span>
            </button>
          </nav>

          <div className="sidebar-section-label">Shortcuts &amp; Tools</div>
          <nav className="sidebar-nav">
            <button
              type="button"
              onClick={handleSeedSampleGroup}
              disabled={seedingSample}
              className="nav-item"
            >
              <span className="nav-item-left">
                <PlusCircle size={17} color="var(--primary)" />
                <span>{seedingSample ? 'Seeding Goa Trip...' : 'Quick Seed Goa Trip'}</span>
              </span>
            </button>

            <button
              type="button"
              disabled={!activeGroup}
              onClick={() => activeGroup && openEditGroupModal(activeGroup)}
              className="nav-item"
            >
              <span className="nav-item-left">
                <Settings2 size={17} color={activeGroup ? 'var(--primary)' : 'currentColor'} />
                <span>Edit Group / Members</span>
              </span>
            </button>
          </nav>
        </div>

        {/* Sidebar Footer: Profile & Logout */}
        <div className="sidebar-footer">
          <div className="user-mini-card">
            <div className="user-avatar-circle">
              {currentUser?.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="user-mini-name">{currentUser?.name}</div>
              <div className="user-mini-email">{currentUser?.email}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="btn-secondary"
            style={{ width: '100%', justifyContent: 'center' }}
          >
            <LogOut size={15} color="var(--primary)" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* MAIN AREA */}
      <div className="main-area">
        {/* TOPBAR */}
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>

            <div className="search-box">
              <Search size={15} className="search-icon" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  activeGroup
                    ? 'Search expenses, payer, or split members...'
                    : 'Search private groups or members...'
                }
                className="search-input"
              />
            </div>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              onClick={toggleThemeMode}
              className="icon-pill-btn"
              title="Switch Dark / Light Mode"
            >
              {themeMode === 'dark' ? (
                <Sun size={15} color="var(--primary)" />
              ) : (
                <Moon size={15} color="var(--primary)" />
              )}
              <span className="hide-mobile">{themeMode === 'dark' ? 'Light' : 'Dark'}</span>
            </button>

            <button
              type="button"
              onClick={() => (activeGroup ? handleOpenGroup(activeGroup, activeTab) : fetchGroups())}
              className="icon-pill-btn"
              title="Refresh data"
            >
              <RefreshCw
                size={14}
                color="var(--primary)"
                className={groupsLoading || expensesLoading || settlementsLoading ? 'spin' : ''}
              />
              <span className="hide-mobile">Sync</span>
            </button>
          </div>
        </header>

        {/* WORKSPACE CONTENT */}
        <main className="workspace-content">
          {!activeGroup ? (
            /* ========================================== */
            /* SUB-VIEW A: PRIVATE GROUPS DASHBOARD       */
            /* ========================================== */
            <div>
              <div className="section-header-row">
                <div>
                  <h2 className="section-title">Private Groups ({groups.length})</h2>
                  <p className="section-subtitle">
                    Only visible to {currentUser?.name}. Open a group to track expenses and settle up.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleSeedSampleGroup}
                  disabled={seedingSample}
                  className="btn-primary"
                >
                  <PlusCircle size={15} />
                  {seedingSample ? 'Creating Goa Vacation...' : 'Quick Seed "Goa Vacation"'}
                </button>
              </div>

              {groupsError && (
                <div className="alert-box">
                  <AlertCircle size={18} color="var(--primary)" style={{ flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>{groupsError}</div>
                  <button type="button" onClick={fetchGroups} className="btn-secondary">
                    Retry
                  </button>
                </div>
              )}

              {/* Featured Group Summary Cards */}
              {groups.length > 0 && (
                <div className="summary-cards-grid">
                  {filteredGroups.slice(0, 4).map((g) => {
                    const { Icon, tag } = getGroupMeta(g.name);
                    return (
                      <div
                        key={g._id}
                        onClick={() => handleOpenGroup(g)}
                        className="summary-card clickable"
                      >
                        <div className="summary-card-top">
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                            <div className="summary-card-icon-wrap">
                              <Icon size={18} />
                            </div>
                            <div>
                              <div
                                style={{
                                  fontWeight: 700,
                                  fontSize: '0.95rem',
                                  color: 'var(--text-main)',
                                }}
                              >
                                {g.name}
                              </div>
                              <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                                Created {new Date(g.createdAt).toLocaleDateString()}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            className="arrow-circle-btn"
                            title="Open group"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenGroup(g);
                            }}
                          >
                            <ArrowUpRight size={15} />
                          </button>
                        </div>

                        <div className="summary-card-chips">
                          <span className="meta-chip">
                            <Users size={11} color="var(--primary)" /> {g.members.length} members
                          </span>
                          <span className="meta-chip">{tag}</span>
                        </div>

                        <div className="summary-card-bottom">
                          <div>
                            <span className="kpi-number">{g.members.length}</span>{' '}
                            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                              members
                            </span>
                          </div>
                          <span className="kpi-sub">Open &amp; Settle Up →</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="app-grid">
                {/* Create New Group Panel */}
                <section className="card">
                  <div className="card-title">
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <FolderPlus size={18} color="var(--primary)" />
                      Create a New Group
                    </span>
                    <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>2–6 Members</span>
                  </div>

                  {/* Week 1 Theme Presets */}
                  <div className="form-group">
                    <label className="form-label">Group Theme Preset</label>
                    <div className="theme-bar">
                      {GROUP_THEMES.map((t) => {
                        const ThemeIcon = t.Icon;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => handleSelectThemePreset(t)}
                            className={`theme-btn ${selectedThemeId === t.id ? 'active' : ''}`}
                          >
                            <ThemeIcon size={13} color="var(--primary)" />
                            <span>{t.label}</span>
                          </button>
                        );
                      })}
                    </div>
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
                        required
                      />
                    </div>

                    <div className="form-group">
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: '0.4rem',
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

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.42rem' }}>
                        {memberInputs.map((member, idx) => (
                          <div key={idx} style={{ display: 'flex', gap: '0.4rem' }}>
                            <input
                              type="text"
                              placeholder={`Member #${idx + 1}`}
                              value={member}
                              onChange={(e) => handleMemberChange(idx, e.target.value)}
                              className="input-text"
                              required
                            />
                            {memberInputs.length > 2 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveMemberSlot(idx)}
                                className="btn-icon"
                                title="Remove member slot"
                              >
                                <Trash2 size={15} />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {createGroupError && (
                      <p style={{ color: 'var(--primary)', fontSize: '0.8rem', marginBottom: '0.75rem' }}>
                        {createGroupError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={creatingGroup}
                      className="btn-primary"
                      style={{ width: '100%', marginTop: '0.4rem' }}
                    >
                      <PlusCircle size={16} />
                      {creatingGroup ? 'Creating...' : 'Create Group'}
                    </button>
                  </form>
                </section>

                {/* All Groups Directory Table */}
                <section className="card">
                  <div className="card-title">
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Layers size={18} color="var(--primary)" />
                      All Groups Directory
                    </span>
                    <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {filteredGroups.length} shown
                    </span>
                  </div>

                  {groupsLoading && groups.length === 0 ? (
                    <div className="empty-state">
                      <RefreshCw size={22} className="spin" color="var(--primary)" />
                      <p style={{ marginTop: '0.6rem' }}>Loading your private groups...</p>
                    </div>
                  ) : filteredGroups.length === 0 ? (
                    <div className="empty-state">
                      <Layers size={28} color="var(--primary)" style={{ marginBottom: '0.5rem' }} />
                      <p style={{ fontWeight: 700, color: 'var(--text-main)' }}>No groups found</p>
                      <p style={{ fontSize: '0.82rem', marginTop: '0.25rem' }}>
                        Create a group on the left or click Quick Seed "Goa Vacation".
                      </p>
                    </div>
                  ) : (
                    <div className="table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Group Name</th>
                            <th>Members</th>
                            <th className="hide-mobile">Created</th>
                            <th style={{ textAlign: 'right' }}>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredGroups.map((g) => {
                            const { Icon } = getGroupMeta(g.name);
                            return (
                              <tr
                                key={g._id}
                                style={{ cursor: 'pointer' }}
                                onClick={() => handleOpenGroup(g)}
                              >
                                <td>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                                    <Icon size={16} color="var(--primary)" />
                                    <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                                      {g.name}
                                    </span>
                                  </div>
                                </td>
                                <td>
                                  <div className="members-list">
                                    {g.members.map((m) => (
                                      <span key={m} className="meta-chip">
                                        {m}
                                      </span>
                                    ))}
                                  </div>
                                </td>
                                <td className="hide-mobile">
                                  {new Date(g.createdAt).toLocaleDateString()}
                                </td>
                                <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                                  <button
                                    type="button"
                                    onClick={(e) => openEditGroupModal(g, e)}
                                    className="btn-icon"
                                    title="Edit group / members"
                                  >
                                    <Edit2 size={15} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => handleDeleteGroup(g._id, e)}
                                    className="btn-icon"
                                    title="Delete group"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleOpenGroup(g);
                                    }}
                                    className="btn-icon accent"
                                    title="Open group"
                                  >
                                    <ArrowUpRight size={16} />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </div>
            </div>
          ) : (
            /* ================================================= */
            /* SUB-VIEW B: ACTIVE GROUP WORKSPACE + SETTLE UP    */
            /* ================================================= */
            <div>
              {/* Breadcrumb Bar */}
              <div className="section-header-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveGroup(null);
                      setSearchQuery('');
                    }}
                    className="btn-secondary"
                  >
                    <ArrowLeft size={15} color="var(--primary)" />
                    Back to Groups
                  </button>
                  <h2
                    className="section-title"
                    style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                  >
                    <ActiveGroupIcon size={20} color="var(--primary)" />
                    <span>{activeGroup.name}</span>
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={(e) => openEditGroupModal(activeGroup, e)}
                  className="btn-secondary"
                >
                  <Settings2 size={14} color="var(--primary)" />
                  Edit Group &amp; Members
                </button>
              </div>

              {expenseError && (
                <div className="alert-box">
                  <AlertCircle size={18} color="var(--primary)" style={{ flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>{expenseError}</div>
                  <button
                    type="button"
                    onClick={() => handleOpenGroup(activeGroup, activeTab)}
                    className="btn-secondary"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Top 3 Matte Charcoal Summary Cards */}
              <div className="summary-cards-grid">
                <div className="summary-card">
                  <div className="summary-card-top">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                      <div className="summary-card-icon-wrap">
                        <Wallet size={18} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Group Spent</div>
                        <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                          Total recorded expenses
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="summary-card-bottom">
                    <div className="kpi-number">₹{formatAmount(totalSpent)}</div>
                    <span className="kpi-sub">{expenses.length} expenses</span>
                  </div>
                </div>

                <div className="summary-card">
                  <div className="summary-card-top">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                      <div className="summary-card-icon-wrap">
                        <Users size={18} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                          Equal Share / Member
                        </div>
                        <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                          Total divided by {activeGroup.members.length}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="summary-card-bottom">
                    <div className="kpi-number">₹{formatAmount(equalShare)}</div>
                    <span className="kpi-sub">{activeGroup.members.length} members</span>
                  </div>
                </div>

                <div className="summary-card">
                  <div className="summary-card-top">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                      <div className="summary-card-icon-wrap">
                        <Handshake size={18} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Settle Up Status</div>
                        <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                          Minimal transfers needed
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="summary-card-bottom">
                    <div className="kpi-number">
                      {settlements?.payments?.length ? pendingPaymentsCount : 0}
                    </div>
                    <span className="kpi-sub">
                      {pendingPaymentsCount === 0 ? 'All settled' : 'pending transfers'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Group Summary / Insights Banner */}
              <div className="insight-banner">
                <div className="insight-left">
                  <div className="insight-icon-box">
                    <FileText size={17} />
                  </div>
                  <div className="insight-text">
                    <strong>SplitEasy Summary:</strong> {insightSummary}
                  </div>
                </div>
                <button type="button" onClick={handleCopySummary} className="btn-secondary">
                  {copiedSummary ? (
                    <Check size={14} color="var(--primary)" />
                  ) : (
                    <Copy size={14} color="var(--primary)" />
                  )}
                  <span>{copiedSummary ? 'Copied' : 'Copy Summary'}</span>
                </button>
              </div>

              <div className="app-grid">
                {/* LEFT COLUMN: Members + Add Expense Form */}
                <div>
                  <section className="card">
                    <div className="card-title">
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Users size={18} color="var(--primary)" />
                        Group Members ({activeGroup.members.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditGroupModal(activeGroup)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--primary)',
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Manage
                      </button>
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

                  <section className="card">
                    <div className="card-title">
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Receipt size={18} color="var(--primary)" />
                        Add Expense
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

                      {/* Stretch Goal: Custom split selector */}
                      <div className="stretch-box">
                        <div className="stretch-header">
                          <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                            Who Shares This?
                          </span>
                          <span className="stretch-badge">Custom Split</span>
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
                                  style={{ pointerEvents: 'none', accentColor: '#c6a467' }}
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
                              fontWeight: 700,
                            }}
                          >
                            Reset to Everyone
                          </button>
                        </div>
                      </div>

                      {addExpenseError && (
                        <p style={{ color: 'var(--primary)', fontSize: '0.8rem', marginBottom: '0.75rem' }}>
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

                {/* RIGHT COLUMN: Tabbed Workspace */}
                <div>
                  <div className="card" style={{ paddingBottom: '1.25rem' }}>
                    <div className="tabs-header">
                      <div className="tabs-list">
                        <button
                          type="button"
                          onClick={() => setActiveTab('all')}
                          className={`tab-btn ${activeTab === 'all' ? 'active' : ''}`}
                        >
                          All Overview
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('settle')}
                          className={`tab-btn ${activeTab === 'settle' ? 'active' : ''}`}
                        >
                          Settle Up ({settlements?.payments?.length || 0})
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('balances')}
                          className={`tab-btn ${activeTab === 'balances' ? 'active' : ''}`}
                        >
                          Balances
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('expenses')}
                          className={`tab-btn ${activeTab === 'expenses' ? 'active' : ''}`}
                        >
                          Expenses ({expenses.length})
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => fetchSettlements(activeGroup._id)}
                        className="btn-secondary"
                        style={{ padding: '0.32rem 0.65rem', marginBottom: '0.35rem' }}
                        title="Recalculate settlements"
                      >
                        <RefreshCw
                          size={12}
                          color="var(--primary)"
                          className={settlementsLoading ? 'spin' : ''}
                        />
                        <span>Recalculate</span>
                      </button>
                    </div>

                    {/* SECTION 1: SETTLE UP */}
                    {(activeTab === 'all' || activeTab === 'settle') && (
                      <div style={{ marginBottom: activeTab === 'all' ? '1.75rem' : 0 }}>
                        <div className="card-title" style={{ marginBottom: '0.75rem' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Handshake size={18} color="var(--primary)" />
                            Settle Up — Who Pays Whom
                          </span>
                        </div>

                        {settlementsError && (
                          <div className="alert-box">
                            <AlertCircle size={16} color="var(--primary)" style={{ flexShrink: 0 }} />
                            <span>{settlementsError}</span>
                          </div>
                        )}

                        {settlementsLoading && !settlements ? (
                          <div className="empty-state" style={{ padding: '1.25rem' }}>
                            Calculating who pays whom...
                          </div>
                        ) : !settlements || settlements.payments.length === 0 ? (
                          <div className="all-settled-box">
                            <CheckCircle2 size={26} color="var(--primary)" />
                            <div style={{ fontWeight: 700, fontSize: '1.02rem' }}>All settled!</div>
                            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                              Everyone in <strong>{activeGroup.name}</strong> is even — nothing left
                              to pay.
                            </p>
                          </div>
                        ) : (
                          <div className="settlement-list">
                            {settlements.payments.every((p) => p.isPaid) && (
                              <div className="all-settled-box" style={{ padding: '0.9rem 1rem' }}>
                                <CheckCircle2 size={22} color="var(--primary)" />
                                <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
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
                                  <div
                                    className={`settlement-sentence ${
                                      payment.isPaid ? 'paid-text' : ''
                                    }`}
                                  >
                                    <strong>{payment.from}</strong> pays{' '}
                                    <strong>{payment.to}</strong>{' '}
                                    <span className="settlement-amount-pill">
                                      ₹{formatAmount(payment.amount)}
                                    </span>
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
                      </div>
                    )}

                    {/* SECTION 2: BALANCES (Restrained + / - palette) */}
                    {(activeTab === 'all' || activeTab === 'balances') && (
                      <div style={{ marginBottom: activeTab === 'all' ? '1.75rem' : 0 }}>
                        <div className="card-title" style={{ marginBottom: '0.75rem' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Wallet size={18} color="var(--primary)" />
                            Balance Breakdown
                          </span>
                          <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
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
                                      Paid: <strong>₹{item.paid.toFixed(2)}</strong> • Share: ₹
                                      {item.share.toFixed(2)}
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
                                      <span className="badge-amount positive">
                                        +₹{item.net.toFixed(2)}
                                      </span>
                                    </>
                                  )}

                                  {isNegative && (
                                    <>
                                      <span className="badge-tag owes">
                                        <ArrowUpRight size={12} style={{ marginRight: '3px' }} />
                                        Owes money
                                      </span>
                                      <span className="badge-amount negative">
                                        -₹{Math.abs(item.net).toFixed(2)}
                                      </span>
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
                      </div>
                    )}

                    {/* SECTION 3: EXPENSE HISTORY DATA TABLE */}
                    {(activeTab === 'all' || activeTab === 'expenses') && (
                      <div>
                        <div className="card-title" style={{ marginBottom: '0.75rem' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Receipt size={18} color="var(--primary)" />
                            Expense History ({filteredExpenses.length})
                          </span>
                        </div>

                        {expensesLoading ? (
                          <div className="empty-state">Loading expenses...</div>
                        ) : filteredExpenses.length === 0 ? (
                          <div className="empty-state">
                            <Receipt size={28} color="var(--primary)" style={{ marginBottom: '0.5rem' }} />
                            <p style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                              No expenses found
                            </p>
                            <p style={{ fontSize: '0.82rem', marginTop: '0.25rem' }}>
                              Add an expense using the form to calculate balances and settlements.
                            </p>
                          </div>
                        ) : (
                          <div className="table-wrap">
                            <table className="data-table">
                              <thead>
                                <tr>
                                  <th>Description</th>
                                  <th>Paid By</th>
                                  <th className="hide-mobile">Split Among</th>
                                  <th className="hide-mobile">Date</th>
                                  <th>Amount</th>
                                  <th style={{ textAlign: 'right' }}>Actions</th>
                                </tr>
                              </thead>
                              <tbody>
                                {filteredExpenses.map((expense) => {
                                  const formattedDate = expense.date
                                    ? new Date(expense.date).toLocaleDateString(undefined, {
                                        month: 'short',
                                        day: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })
                                    : 'Recently';

                                  return (
                                    <tr key={expense._id}>
                                      <td>
                                        <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                                          {expense.description}
                                        </div>
                                      </td>
                                      <td>
                                        <span className="meta-chip">{expense.paidBy}</span>
                                      </td>
                                      <td className="hide-mobile" style={{ fontSize: '0.78rem' }}>
                                        {expense.sharedBy?.join(', ') || 'All'}
                                      </td>
                                      <td className="hide-mobile" style={{ whiteSpace: 'nowrap' }}>
                                        <span
                                          style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '4px',
                                            fontSize: '0.78rem',
                                          }}
                                        >
                                          <Calendar size={12} color="var(--primary)" />
                                          {formattedDate}
                                        </span>
                                      </td>
                                      <td>
                                        <strong style={{ color: 'var(--text-main)' }}>
                                          ₹{expense.amount.toFixed(2)}
                                        </strong>
                                      </td>
                                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                                        <button
                                          type="button"
                                          onClick={() => startEditExpense(expense)}
                                          className="btn-icon accent"
                                          title="Edit expense (PUT)"
                                        >
                                          <Edit2 size={15} />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteExpense(expense._id)}
                                          className="btn-icon"
                                          title="Delete expense"
                                        >
                                          <Trash2 size={15} />
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* MODALS */}
      <EditExpenseModal
        editingExpense={editingExpense}
        activeGroup={activeGroup}
        editDesc={editDesc}
        setEditDesc={setEditDesc}
        editAmount={editAmount}
        setEditAmount={setEditAmount}
        editPaidBy={editPaidBy}
        setEditPaidBy={setEditPaidBy}
        editError={editError}
        savingEdit={savingEdit}
        onClose={() => setEditingExpense(null)}
        onSave={handleSaveEdit}
      />

      <EditGroupModal
        editingGroup={editingGroup}
        editGroupName={editGroupName}
        setEditGroupName={setEditGroupName}
        editGroupMembers={editGroupMembers}
        setEditGroupMembers={setEditGroupMembers}
        editGroupError={editGroupError}
        savingGroup={savingGroup}
        onClose={() => setEditingGroup(null)}
        onSave={handleSaveGroupEdit}
      />
    </div>
  );
}
