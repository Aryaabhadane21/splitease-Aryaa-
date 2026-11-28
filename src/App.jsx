import React, { useState, useMemo } from 'react';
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
  Coins
} from 'lucide-react';

const THEMES = [
  { id: 'trip', label: 'Goa Trip 🏖️', icon: '🏖️' },
  { id: 'hostel', label: 'Hostel Room 🏢', icon: '🏢' },
  { id: 'rent', label: 'Flat Rent & Bills 🏠', icon: '🏠' },
  { id: 'party', label: 'Weekend Party 🎉', icon: '🎉' },
];

export default function App() {
  const [theme, setTheme] = useState(THEMES[0].id);
  const [people, setPeople] = useState(['Aman', 'Riya', 'Karan']);
  const [newPersonName, setNewPersonName] = useState('');
  const [personError, setPersonError] = useState('');

  // Expenses State
  const [expenses, setExpenses] = useState([
    {
      id: 'demo-1',
      description: 'Dinner',
      amount: 900,
      paidBy: 'Aman',
      sharedBy: ['Aman', 'Riya', 'Karan'],
      date: 'Just now',
    },
    {
      id: 'demo-2',
      description: 'Snacks',
      amount: 300,
      paidBy: 'Riya',
      sharedBy: ['Aman', 'Riya', 'Karan'],
      date: 'Just now',
    },
  ]);

  // Form State
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState('Aman');
  // Stretch goal: allow choosing who shares each expense
  const [sharedBy, setSharedBy] = useState(['Aman', 'Riya', 'Karan']);
  const [customSplitEnabled, setCustomSplitEnabled] = useState(false);
  const [formError, setFormError] = useState('');

  // Update paidBy and sharedBy if people changes
  React.useEffect(() => {
    if (!people.includes(paidBy) && people.length > 0) {
      setPaidBy(people[0]);
    }
    setSharedBy((prev) => {
      const filtered = prev.filter((p) => people.includes(p));
      return filtered.length > 0 ? filtered : [...people];
    });
  }, [people]);

  // Add person handler (2 to 6 people requirement)
  const handleAddPerson = (e) => {
    e?.preventDefault();
    const trimmed = newPersonName.trim();
    if (!trimmed) return;

    if (people.length >= 6) {
      setPersonError('Maximum 6 people allowed for this group.');
      return;
    }
    if (people.some((p) => p.toLowerCase() === trimmed.toLowerCase())) {
      setPersonError('This name is already in the group.');
      return;
    }

    const updated = [...people, trimmed];
    setPeople(updated);
    setSharedBy(updated);
    setNewPersonName('');
    setPersonError('');
  };

  // Remove person handler
  const handleRemovePerson = (nameToRemove) => {
    if (people.length <= 2) {
      setPersonError('At least 2 people are required to split expenses.');
      return;
    }
    const hasExpenses = expenses.some(
      (exp) => exp.paidBy === nameToRemove || exp.sharedBy.includes(nameToRemove)
    );
    if (hasExpenses) {
      if (
        !window.confirm(
          `"${nameToRemove}" is involved in existing expenses. Removing them will also update those expenses. Continue?`
        )
      ) {
        return;
      }
    }
    const updated = people.filter((p) => p !== nameToRemove);
    setPeople(updated);
    // Cleanup expenses
    setExpenses((prev) =>
      prev
        .filter((exp) => exp.paidBy !== nameToRemove)
        .map((exp) => ({
          ...exp,
          sharedBy: exp.sharedBy.filter((p) => p !== nameToRemove),
        }))
        .filter((exp) => exp.sharedBy.length > 0)
    );
    setPersonError('');
  };

  // Add expense handler
  const handleAddExpense = (e) => {
    e.preventDefault();
    setFormError('');

    const parsedAmount = parseFloat(amount);
    if (!description.trim()) {
      setFormError('Please enter an expense description.');
      return;
    }
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setFormError('Please enter a valid positive amount.');
      return;
    }
    if (!paidBy) {
      setFormError('Please select who paid for this expense.');
      return;
    }
    if (sharedBy.length === 0) {
      setFormError('At least one person must share this expense.');
      return;
    }

    const newExpense = {
      id: Date.now().toString(),
      description: description.trim(),
      amount: parsedAmount,
      paidBy,
      sharedBy: customSplitEnabled ? sharedBy : [...people],
      date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setExpenses([newExpense, ...expenses]);
    setDescription('');
    setAmount('');
    setFormError('');
  };

  // Delete expense
  const handleDeleteExpense = (id) => {
    setExpenses(expenses.filter((exp) => exp.id !== id));
  };

  // Toggle stretch goal split person
  const toggleSharedPerson = (person) => {
    if (sharedBy.includes(person)) {
      if (sharedBy.length === 1) return; // keep at least 1
      setSharedBy(sharedBy.filter((p) => p !== person));
    } else {
      setSharedBy([...sharedBy, person]);
    }
  };

  // Reset to default test example from PDF
  const handleLoadTestExample = () => {
    setPeople(['Aman', 'Riya', 'Karan']);
    setExpenses([
      {
        id: 'test-1',
        description: 'Dinner',
        amount: 900,
        paidBy: 'Aman',
        sharedBy: ['Aman', 'Riya', 'Karan'],
        date: 'Test Case',
      },
      {
        id: 'test-2',
        description: 'Snacks',
        amount: 300,
        paidBy: 'Riya',
        sharedBy: ['Aman', 'Riya', 'Karan'],
        date: 'Test Case',
      },
    ]);
    setPaidBy('Aman');
    setSharedBy(['Aman', 'Riya', 'Karan']);
    setCustomSplitEnabled(false);
    setPersonError('');
    setFormError('');
  };

  // Reset everything to empty
  const handleClearAll = () => {
    if (window.confirm('Clear all expenses?')) {
      setExpenses([]);
    }
  };

  // Core Calculations (calculated fresh from array every time it changes)
  const { totalSpent, equalSharePerPerson, personBalances } = useMemo(() => {
    const total = expenses.reduce((acc, curr) => acc + curr.amount, 0);
    const numPeople = people.length || 1;
    const share = numPeople > 0 ? total / numPeople : 0;

    // Track for each person: total paid and their portion of share
    const balances = people.map((person) => {
      // Total amount this person paid
      const paid = expenses
        .filter((exp) => exp.paidBy === person)
        .reduce((sum, exp) => sum + exp.amount, 0);

      // Portion this person owes:
      // If custom split is used for some expenses, calculate their actual split share
      // Otherwise equals standard equal share (total / numPeople)
      const owesForExpenses = expenses.reduce((sum, exp) => {
        if (exp.sharedBy.includes(person)) {
          return sum + exp.amount / exp.sharedBy.length;
        }
        return sum;
      }, 0);

      // Net balance: Paid - Owes
      const net = paid - owesForExpenses;

      return {
        name: person,
        paid,
        share: owesForExpenses,
        net,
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
              <p className="logo-subtitle">Week 1: Shared Expense Tracker</p>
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

        {/* Example Match Banner */}
        <div className="alert-box">
          <Sparkles size={18} />
          <div style={{ flex: 1 }}>
            <strong>Testing Week 1 logic?</strong> Click{' '}
            <button
              onClick={handleLoadTestExample}
              className="btn-demo"
              style={{ marginLeft: '4px' }}
            >
              Load Example (Aman, Riya, Karan)
            </button>{' '}
            to instantly test the exact PDF test case!
          </div>
        </div>
      </header>

      {/* Main Grid: Left Column (Inputs) & Right Column (Summaries & List) */}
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
                Min 2 • Max 6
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
              />
              <button
                type="submit"
                disabled={people.length >= 6 || !newPersonName.trim()}
                className="btn-primary"
              >
                <PlusCircle size={16} />
                Add
              </button>
            </form>

            {personError && (
              <p style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: '0.25rem' }}>
                {personError}
              </p>
            )}

            <div className="members-list">
              {people.map((person) => (
                <div key={person} className="member-pill">
                  <span className="member-avatar">{person.charAt(0).toUpperCase()}</span>
                  <span>{person}</span>
                  {people.length > 2 && (
                    <button
                      type="button"
                      onClick={() => handleRemovePerson(person)}
                      className="member-remove-btn"
                      title={`Remove ${person}`}
                    >
                      &times;
                    </button>
                  )}
                </div>
              ))}
            </div>
            <p className="helper-text">
              Add the 2 to 6 people sharing expenses for this {THEMES.find((t) => t.id === theme)?.label}.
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
                />
              </div>

              <div className="form-group">
                <label className="form-label">Amount (₹)</label>
                <input
                  type="number"
                  placeholder="0.00"
                  min="0"
                  step="any"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="input-text"
                  style={{ width: '100%' }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Paid By</label>
                <select
                  value={paidBy}
                  onChange={(e) => setPaidBy(e.target.value)}
                  className="select-box"
                >
                  {people.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              {/* Stretch Goal: Custom split selection */}
              <div className="stretch-box">
                <div className="stretch-header">
                  <span style={{ fontSize: '0.8rem', fontWeight: '700' }}>
                    Who Shares This?
                  </span>
                  <span className="stretch-badge">Stretch Goal</span>
                </div>
                <div className="split-checkboxes">
                  {people.map((p) => {
                    const isSelected = sharedBy.includes(p);
                    return (
                      <span
                        key={p}
                        onClick={() => {
                          setCustomSplitEnabled(true);
                          toggleSharedPerson(p);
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
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    marginTop: '0.5rem',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSharedBy([...people]);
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

              {formError && (
                <p
                  style={{
                    color: 'var(--danger)',
                    fontSize: '0.8rem',
                    marginBottom: '0.75rem',
                  }}
                >
                  {formError}
                </p>
              )}

              <button type="submit" className="btn-primary" style={{ width: '100%' }}>
                <PlusCircle size={16} />
                Add Expense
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
                <div className="metric-value">
                  ₹{equalSharePerPerson.toFixed(2)}
                </div>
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
              {personBalances.map((item) => {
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
          </section>

          {/* Card 5: Expense List */}
          <section className="card">
            <div className="card-title">
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Receipt size={18} color="var(--primary)" />
                Expense History ({expenses.length})
              </span>
              {expenses.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="btn-secondary"
                  style={{ color: 'var(--danger)', fontSize: '0.75rem' }}
                >
                  Clear All
                </button>
              )}
            </div>

            {expenses.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">🧾</div>
                <p>No expenses added yet.</p>
                <p style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>
                  Use the form on the left to add your first expense!
                </p>
              </div>
            ) : (
              <div className="expense-items">
                {expenses.map((expense) => (
                  <div key={expense.id} className="expense-row">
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
                            Split among: {expense.sharedBy.join(', ')}
                          </span>
                          {expense.date && (
                            <>
                              <span>•</span>
                              <span>{expense.date}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="expense-actions">
                      <div className="expense-amount">₹{expense.amount.toFixed(2)}</div>
                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(expense.id)}
                        className="btn-delete"
                        title="Delete expense"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
