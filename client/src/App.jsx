import React, { useState, useEffect, useMemo } from 'react';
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
  HelpCircle,
  RefreshCw,
  Coins,
  AlertCircle,
  Edit2,
  Calendar,
  X,
  Save,
  Check
} from 'lucide-react';

const API_BASE = '/api';

const THEMES = [
  { id: 'trip', label: 'Goa Trip 🏖️', icon: '🏖️' },
  { id: 'hostel', label: 'Hostel Room 🏢', icon: '🏢' },
  { id: 'rent', label: 'Flat Rent & Bills 🏠', icon: '🏠' },
  { id: 'party', label: 'Weekend Party 🎉', icon: '🎉' },
];

export default function App() {
  const [theme, setTheme] = useState(THEMES[0].id);

  // Database-backed states (Array of objects with _id)
  const [people, setPeople] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [serverError, setServerError] = useState('');

  // Add person form
  const [newPersonName, setNewPersonName] = useState('');
  const [personError, setPersonError] = useState('');
  const [addingPerson, setAddingPerson] = useState(false);

  // Add expense form
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [sharedBy, setSharedBy] = useState([]);
  const [customSplitEnabled, setCustomSplitEnabled] = useState(false);
  const [formError, setFormError] = useState('');
  const [addingExpense, setAddingExpense] = useState(false);

  // Edit Expense (Stretch Goal)
  const [editingExpense, setEditingExpense] = useState(null);
  const [editDesc, setEditDesc] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editPaidBy, setEditPaidBy] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');

  // Postman / API Client Simulator Modal
  const [showPostman, setShowPostman] = useState(false);
  const [postmanMethod, setPostmanMethod] = useState('POST');
  const [postmanEndpoint, setPostmanEndpoint] = useState('/api/expenses');
  const [postmanBody, setPostmanBody] = useState(
    JSON.stringify({ description: 'Dinner', amount: 900, paidBy: 'Aman' }, null, 2)
  );
  const [postmanResponse, setPostmanResponse] = useState(null);
  const [postmanStatus, setPostmanStatus] = useState(null);
  const [postmanLoading, setPostmanLoading] = useState(false);

  const handleSendPostman = async () => {
    try {
      setPostmanLoading(true);
      setPostmanResponse(null);
      setPostmanStatus(null);

      const options = {
        method: postmanMethod,
        headers: { 'Content-Type': 'application/json' },
      };

      if (postmanMethod !== 'GET' && postmanMethod !== 'DELETE') {
        options.body = postmanBody;
      }

      const res = await fetch(postmanEndpoint, options);
      setPostmanStatus(`${res.status} ${res.statusText}`);
      const data = await res.json();
      setPostmanResponse(data);

      // Refresh app data so change is immediately visible
      fetchData();
    } catch (err) {
      setPostmanStatus('500 Error');
      setPostmanResponse({ error: err.message });
    } finally {
      setPostmanLoading(false);
    }
  };

  // 1. Initial Load: Fetch People & Expenses from Express API
  const fetchData = async () => {
    try {
      setLoading(true);
      setServerError('');

      const [peopleRes, expensesRes] = await Promise.all([
        fetch(`${API_BASE}/people`),
        fetch(`${API_BASE}/expenses`),
      ]);

      if (!peopleRes.ok) throw new Error(`Failed to load members (${peopleRes.status})`);
      if (!expensesRes.ok) throw new Error(`Failed to load expenses (${expensesRes.status})`);

      const peopleData = await peopleRes.json();
      const expensesData = await expensesRes.json();

      setPeople(peopleData);
      setExpenses(expensesData);

      if (peopleData.length > 0) {
        setPaidBy((prev) => (prev && peopleData.some((p) => p.name === prev) ? prev : peopleData[0].name));
        setSharedBy(peopleData.map((p) => p.name));
      }
    } catch (err) {
      console.error('API Error:', err);
      setServerError('Cannot connect to the SplitEasy server. Make sure the backend is running on port 5001.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Sync paidBy and sharedBy whenever people list updates
  useEffect(() => {
    if (people.length > 0) {
      if (!people.some((p) => p.name === paidBy)) {
        setPaidBy(people[0].name);
      }
      setSharedBy((prev) => {
        const valid = prev.filter((name) => people.some((p) => p.name === name));
        return valid.length > 0 ? valid : people.map((p) => p.name);
      });
    } else {
      setPaidBy('');
      setSharedBy([]);
    }
  }, [people]);

  // 2. Add Person (POST /api/people)
  const handleAddPerson = async (e) => {
    e?.preventDefault();
    setPersonError('');
    const trimmed = newPersonName.trim();
    if (!trimmed) return;

    if (people.length >= 6) {
      setPersonError('Maximum 6 people allowed for this group.');
      return;
    }

    try {
      setAddingPerson(true);
      const res = await fetch(`${API_BASE}/people`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed }),
      });

      const data = await res.json();
      if (!res.ok) {
        setPersonError(data.error || 'Failed to add member');
        return;
      }

      setPeople((prev) => [...prev, data]);
      setNewPersonName('');
    } catch (err) {
      setPersonError('Server connection error. Please try again.');
    } finally {
      setAddingPerson(false);
    }
  };

  // 3. Remove Person (DELETE /api/people/:id)
  const handleRemovePerson = async (person) => {
    if (people.length <= 2) {
      setPersonError('At least 2 people are required to split expenses.');
      return;
    }

    const hasExpenses = expenses.some(
      (exp) => exp.paidBy === person.name || (exp.sharedBy && exp.sharedBy.includes(person.name))
    );
    if (hasExpenses) {
      if (
        !window.confirm(
          `Removing "${person.name}" will also delete all their expenses (cascade delete). Continue?`
        )
      ) {
        return;
      }
    }

    try {
      const res = await fetch(`${API_BASE}/people/${person._id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error || 'Failed to delete member');
        return;
      }

      // Remove person from state & filter out their expenses
      setPeople((prev) => prev.filter((p) => p._id !== person._id));
      setExpenses((prev) => prev.filter((e) => e.paidBy !== person.name));
      setPersonError('');
    } catch (err) {
      alert('Error deleting person from server.');
    }
  };

  // 4. Add Expense (POST /api/expenses)
  const handleAddExpense = async (e) => {
    e.preventDefault();
    setFormError('');

    const parsedAmount = parseFloat(amount);
    if (!description.trim()) {
      setFormError('Please enter an expense description.');
      return;
    }
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setFormError('Please enter a valid amount greater than 0.');
      return;
    }
    if (!paidBy) {
      setFormError('Please select who paid for this expense.');
      return;
    }

    const splitPeople = customSplitEnabled && sharedBy.length > 0 ? sharedBy : people.map((p) => p.name);

    try {
      setAddingExpense(true);
      const res = await fetch(`${API_BASE}/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: description.trim(),
          amount: parsedAmount,
          paidBy,
          sharedBy: splitPeople,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Failed to add expense.');
        return;
      }

      // Prepend newly added expense
      setExpenses((prev) => [data, ...prev]);
      setDescription('');
      setAmount('');
      setFormError('');
    } catch (err) {
      setFormError('Could not save expense to database.');
    } finally {
      setAddingExpense(false);
    }
  };

  // 5. Delete Expense (DELETE /api/expenses/:id)
  const handleDeleteExpense = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/expenses/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error || 'Failed to delete expense.');
        return;
      }
      setExpenses((prev) => prev.filter((e) => e._id !== id));
    } catch (err) {
      alert('Failed to connect to server to delete expense.');
    }
  };

  // 6. Stretch Goal: Open Edit Expense Modal
  const startEditExpense = (expense) => {
    setEditingExpense(expense);
    setEditDesc(expense.description);
    setEditAmount(expense.amount.toString());
    setEditPaidBy(expense.paidBy);
    setEditError('');
  };

  // 7. Stretch Goal: Save Edited Expense (PUT /api/expenses/:id)
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingExpense) return;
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
      const res = await fetch(`${API_BASE}/expenses/${editingExpense._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: editDesc.trim(),
          amount: parsedAmt,
          paidBy: editPaidBy,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error || 'Failed to update expense.');
        return;
      }

      setExpenses((prev) => prev.map((e) => (e._id === editingExpense._id ? data : e)));
      setEditingExpense(null);
    } catch (err) {
      setEditError('Server error while saving changes.');
    } finally {
      setSavingEdit(false);
    }
  };

  // Helper: Load test scenario into MongoDB Atlas / local DB
  const handleSeedExample = async () => {
    try {
      setLoading(true);
      setServerError('');

      // Add members if not already present
      const names = ['Aman', 'Riya', 'Karan'];
      const currentNames = people.map((p) => p.name);

      for (const name of names) {
        if (!currentNames.includes(name)) {
          await fetch(`${API_BASE}/people`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name }),
          });
        }
      }

      // Add the two test expenses: Aman 900 (Dinner), Riya 300 (Snacks)
      await fetch(`${API_BASE}/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: 'Dinner',
          amount: 900,
          paidBy: 'Aman',
          sharedBy: ['Aman', 'Riya', 'Karan'],
        }),
      });

      await fetch(`${API_BASE}/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: 'Snacks',
          amount: 300,
          paidBy: 'Riya',
          sharedBy: ['Aman', 'Riya', 'Karan'],
        }),
      });

      await fetchData();
    } catch (err) {
      alert('Error loading sample data to server: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Toggle stretch goal split person
  const toggleSharedPerson = (name) => {
    if (sharedBy.includes(name)) {
      if (sharedBy.length === 1) return;
      setSharedBy(sharedBy.filter((p) => p !== name));
    } else {
      setSharedBy([...sharedBy, name]);
    }
  };

  // Core Calculations (Calculated from expenses and people arrays)
  const { totalSpent, equalSharePerPerson, personBalances } = useMemo(() => {
    const total = expenses.reduce((acc, curr) => acc + curr.amount, 0);
    const numPeople = people.length || 1;
    const share = numPeople > 0 ? total / numPeople : 0;

    const balances = people.map((person) => {
      const personName = person.name;

      const paid = expenses
        .filter((exp) => exp.paidBy === personName)
        .reduce((sum, exp) => sum + exp.amount, 0);

      const owes = expenses.reduce((sum, exp) => {
        const splitList = exp.sharedBy && exp.sharedBy.length > 0 ? exp.sharedBy : people.map((p) => p.name);
        if (splitList.includes(personName)) {
          return sum + exp.amount / splitList.length;
        }
        return sum;
      }, 0);

      return {
        _id: person._id,
        name: personName,
        paid,
        share: owes,
        net: paid - owes,
      };
    });

    return {
      totalSpent: total,
      equalSharePerPerson: share,
      personBalances: balances,
    };
  }, [expenses, people]);

  return (
    <div className="container">
      {/* App Header */}
      <header className="app-header">
        <div className="brand-wrapper">
          <div className="logo-area">
            <div className="logo-icon">
              <Coins size={26} />
            </div>
            <div>
              <h1 className="logo-title">SplitEasy</h1>
              <p className="logo-subtitle">Week 2: Full-Stack MERN (Saved to MongoDB)</p>
            </div>
          </div>

          {/* Theme Selector */}
          <div className="theme-bar">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`theme-btn ${theme === t.id ? 'active' : ''}`}
                onClick={() => setTheme(t.id)}
              >
                <span>{t.icon}</span>
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Server Offline Error Banner */}
        {serverError && (
          <div className="alert-box" style={{ background: '#fee2e2', borderColor: '#fca5a5', color: '#991b1b' }}>
            <AlertCircle size={20} />
            <div style={{ flex: 1 }}>
              <strong>Server Error:</strong> {serverError}
            </div>
            <button onClick={fetchData} className="btn-secondary" style={{ padding: '0.25rem 0.6rem' }}>
              <RefreshCw size={14} style={{ marginRight: '4px' }} /> Retry
            </button>
          </div>
        )}

        {/* Persistence & Test Banner */}
        <div className="alert-box">
          <Sparkles size={18} />
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <strong>Week 2 Database Connected:</strong> All changes survive page reloads!
            <button onClick={handleSeedExample} className="btn-demo">
              Load Test Scenario
            </button>
            <button
              onClick={() => setShowPostman(true)}
              className="btn-demo"
              style={{ background: '#ff6c37', color: 'white', borderColor: '#e05624' }}
            >
              🚀 Open Postman API Tester
            </button>
          </div>
          <button
            onClick={fetchData}
            title="Refresh data from server"
            className="btn-secondary"
            style={{ padding: '0.2rem 0.5rem', display: 'flex', alignItems: 'center', gap: '4px' }}
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </header>

      {/* Loading state indicator */}
      {loading && people.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
          <div style={{ fontSize: '1.2rem', fontWeight: 600, color: 'var(--text-muted)' }}>
            Connecting to database and loading data...
          </div>
        </div>
      ) : (
        <div className="app-grid">
          {/* Left Column: Group Setup & Expense Form */}
          <div>
            {/* Card 1: Group Setup (2-6 people) */}
            <section className="card">
              <div className="card-title">
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Users size={18} color="var(--primary)" />
                  Group Members ({people.length}/6)
                </span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Stored in MongoDB
                </span>
              </div>

              <form onSubmit={handleAddPerson} className="group-input-row">
                <input
                  type="text"
                  placeholder="Enter friend's name..."
                  value={newPersonName}
                  onChange={(e) => setNewPersonName(e.target.value)}
                  className="input-text"
                  maxLength={20}
                  disabled={addingPerson || people.length >= 6}
                />
                <button
                  type="submit"
                  disabled={addingPerson || people.length >= 6 || !newPersonName.trim()}
                  className="btn-primary"
                >
                  <PlusCircle size={16} />
                  {addingPerson ? 'Adding...' : 'Add'}
                </button>
              </form>

              {personError && (
                <p style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: '0.25rem' }}>
                  {personError}
                </p>
              )}

              <div className="members-list">
                {people.map((person) => (
                  <div key={person._id || person.name} className="member-pill">
                    <span className="member-avatar">{person.name.charAt(0).toUpperCase()}</span>
                    <span>{person.name}</span>
                    {people.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleRemovePerson(person)}
                        className="member-remove-btn"
                        title={`Remove ${person.name} (and their expenses)`}
                      >
                        &times;
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <p className="helper-text">
                Add 2 to 6 people. Deleting a member also removes their associated expenses.
              </p>
            </section>

            {/* Card 2: Add Expense Form */}
            <section className="card">
              <div className="card-title">
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Receipt size={18} color="var(--primary)" />
                  Add an Expense
                </span>
              </div>

              <form onSubmit={handleAddExpense}>
                <div className="form-group">
                  <label className="form-label">Expense Description</label>
                  <input
                    type="text"
                    placeholder="e.g. Dinner, Snacks, Uber, Hotel"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="input-text"
                    style={{ width: '100%' }}
                    disabled={addingExpense || people.length === 0}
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
                    disabled={addingExpense || people.length === 0}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Paid By</label>
                  <select
                    value={paidBy}
                    onChange={(e) => setPaidBy(e.target.value)}
                    className="select-box"
                    disabled={addingExpense || people.length === 0}
                  >
                    {people.length === 0 ? (
                      <option value="">Add members first</option>
                    ) : (
                      people.map((p) => (
                        <option key={p._id || p.name} value={p.name}>
                          {p.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                {/* Stretch Goal: Custom split selection */}
                {people.length > 0 && (
                  <div className="stretch-box">
                    <div className="stretch-header">
                      <span style={{ fontSize: '0.8rem', fontWeight: '700' }}>
                        Who Shares This?
                      </span>
                      <span className="stretch-badge">Stretch Goal</span>
                    </div>
                    <div className="split-checkboxes">
                      {people.map((p) => {
                        const isSelected = sharedBy.includes(p.name);
                        return (
                          <span
                            key={p.name}
                            onClick={() => {
                              setCustomSplitEnabled(true);
                              toggleSharedPerson(p.name);
                            }}
                            className={`split-chip ${isSelected ? 'selected' : ''}`}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              readOnly
                              style={{ pointerEvents: 'none' }}
                            />
                            {p.name}
                          </span>
                        );
                      })}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                      <button
                        type="button"
                        onClick={() => {
                          setSharedBy(people.map((p) => p.name));
                          setCustomSplitEnabled(false);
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
                )}

                {formError && (
                  <p style={{ color: 'var(--danger)', fontSize: '0.8rem', marginBottom: '0.75rem' }}>
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={addingExpense || people.length === 0}
                  className="btn-primary"
                  style={{ width: '100%' }}
                >
                  <PlusCircle size={16} />
                  {addingExpense ? 'Saving to Database...' : 'Save Expense'}
                </button>
              </form>
            </section>
          </div>

          {/* Right Column: Totals, Balance View, & Expense List */}
          <div>
            {/* Card 3: Totals Summary */}
            <div className="metrics-grid">
              <div className="metric-card">
                <div className="metric-icon">
                  <Wallet size={24} />
                </div>
                <div>
                  <div className="metric-label">Total Spent</div>
                  <div className="metric-value">₹{totalSpent.toFixed(2)}</div>
                </div>
              </div>

              <div className="metric-card">
                <div className="metric-icon" style={{ background: '#fef3c7', color: '#b45309' }}>
                  <Users size={24} />
                </div>
                <div>
                  <div className="metric-label">Equal Share / Person</div>
                  <div className="metric-value">₹{equalSharePerPerson.toFixed(2)}</div>
                </div>
              </div>
            </div>

            {/* Card 4: Balance View */}
            <section className="card">
              <div className="card-title">
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Wallet size={18} color="var(--primary)" />
                  Balance View
                </span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Paid minus share
                </span>
              </div>

              <div className="balances-list">
                {personBalances.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    Add at least 2 members to view balances.
                  </p>
                ) : (
                  personBalances.map((item) => {
                    const isPositive = item.net > 0.001;
                    const isNegative = item.net < -0.001;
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
                  })
                )}
              </div>
            </section>

            {/* Card 5: Expense History (with Edit & Delete) */}
            <section className="card">
              <div className="card-title">
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Receipt size={18} color="var(--primary)" />
                  Expense History ({expenses.length})
                </span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Newest first
                </span>
              </div>

              {expenses.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">🧾</div>
                  <p>No expenses found in database.</p>
                  <p style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>
                    Add an expense using the form to see it persisted!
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
                              <span>
                                Split: {expense.sharedBy?.join(', ') || 'All'}
                              </span>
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
                          
                          {/* Stretch Goal: Edit button (PUT /api/expenses/:id) */}
                          <button
                            type="button"
                            onClick={() => startEditExpense(expense)}
                            className="btn-delete"
                            title="Edit expense (PUT route)"
                            style={{ color: 'var(--primary)' }}
                          >
                            <Edit2 size={16} />
                          </button>

                          {/* Delete button (DELETE /api/expenses/:id) */}
                          <button
                            type="button"
                            onClick={() => handleDeleteExpense(expense._id)}
                            className="btn-delete"
                            title="Delete expense"
                          >
                            <Trash2 size={17} />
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
      )}

      {/* Stretch Goal: Edit Expense Modal */}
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
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1rem',
              }}
            >
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Edit Expense (PUT)</h3>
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
                />
              </div>

              <div className="form-group">
                <label className="form-label">Paid By</label>
                <select
                  value={editPaidBy}
                  onChange={(e) => setEditPaidBy(e.target.value)}
                  className="select-box"
                >
                  {people.map((p) => (
                    <option key={p._id || p.name} value={p.name}>
                      {p.name}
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
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="btn-primary"
                >
                  <Save size={15} />
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Postman / API Client Simulator Modal */}
      {showPostman && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
        >
          <div
            style={{
              background: '#1e293b',
              color: '#f8fafc',
              borderRadius: 'var(--radius-lg)',
              maxWidth: '620px',
              width: '100%',
              padding: '1.5rem',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.4)',
              border: '1px solid #334155',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1rem',
                borderBottom: '1px solid #334155',
                paddingBottom: '0.75rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    background: '#ff6c37',
                    color: 'white',
                    fontWeight: 800,
                    fontSize: '0.75rem',
                    padding: '3px 8px',
                    borderRadius: '4px',
                  }}
                >
                  POSTMAN API CLIENT
                </span>
                <span style={{ fontSize: '0.95rem', fontWeight: 600 }}>Test Express Backend</span>
              </div>
              <button
                onClick={() => setShowPostman(false)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* URL Bar */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '1rem' }}>
              <select
                value={postmanMethod}
                onChange={(e) => setPostmanMethod(e.target.value)}
                style={{
                  background: '#0f172a',
                  color: postmanMethod === 'POST' ? '#38bdf8' : '#4ade80',
                  fontWeight: 700,
                  border: '1px solid #475569',
                  borderRadius: '6px',
                  padding: '0.5rem 0.75rem',
                  outline: 'none',
                }}
              >
                <option value="POST">POST</option>
                <option value="GET">GET</option>
                <option value="DELETE">DELETE</option>
                <option value="PUT">PUT</option>
              </select>

              <input
                type="text"
                value={postmanEndpoint}
                onChange={(e) => setPostmanEndpoint(e.target.value)}
                style={{
                  flex: 1,
                  background: '#0f172a',
                  color: '#f8fafc',
                  border: '1px solid #475569',
                  borderRadius: '6px',
                  padding: '0.5rem 0.75rem',
                  fontFamily: 'monospace',
                  fontSize: '0.9rem',
                }}
              />

              <button
                type="button"
                onClick={handleSendPostman}
                disabled={postmanLoading}
                style={{
                  background: '#ff6c37',
                  color: 'white',
                  fontWeight: 700,
                  border: 'none',
                  borderRadius: '6px',
                  padding: '0.5rem 1.25rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                {postmanLoading ? 'Sending...' : 'Send'}
              </button>
            </div>

            {/* Request Body */}
            {postmanMethod !== 'GET' && (
              <div style={{ marginBottom: '1rem' }}>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '4px', textTransform: 'uppercase' }}>
                  Request Body (JSON)
                </div>
                <textarea
                  rows={4}
                  value={postmanBody}
                  onChange={(e) => setPostmanBody(e.target.value)}
                  style={{
                    width: '100%',
                    background: '#0f172a',
                    color: '#a5f3fc',
                    border: '1px solid #475569',
                    borderRadius: '6px',
                    padding: '0.6rem',
                    fontFamily: 'monospace',
                    fontSize: '0.82rem',
                    resize: 'vertical',
                  }}
                />
              </div>
            )}

            {/* Response Area */}
            {postmanStatus && (
              <div style={{ marginTop: '0.75rem', borderTop: '1px solid #334155', paddingTop: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase' }}>
                    Response
                  </span>
                  <span
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      color: postmanStatus.startsWith('2') ? '#4ade80' : '#f87171',
                    }}
                  >
                    Status: {postmanStatus}
                  </span>
                </div>
                <pre
                  style={{
                    background: '#0f172a',
                    color: '#86efac',
                    padding: '0.6rem',
                    borderRadius: '6px',
                    fontSize: '0.78rem',
                    maxHeight: '120px',
                    overflowY: 'auto',
                    border: '1px solid #334155',
                  }}
                >
                  {JSON.stringify(postmanResponse, null, 2)}
                </pre>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
              <button
                onClick={() => setShowPostman(false)}
                className="btn-secondary"
                style={{ background: '#334155', color: '#f8fafc', border: 'none', padding: '0.4rem 0.8rem' }}
              >
                Close Postman
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
