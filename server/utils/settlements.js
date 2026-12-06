/**
 * Round a numeric amount to 2 decimal places safely, avoiding floating-point noise
 * like 33.329999999999998.
 */
export function roundToTwo(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

/**
 * Compute per-member totals and net balances from members and expenses.
 * Supports equal splits (default) and unequal splits when `expense.sharedBy` is provided.
 *
 * Pure function: no database or Express dependencies.
 */
export function computeGroupBalances(members = [], expenses = []) {
  if (!Array.isArray(members) || members.length === 0) {
    return {
      total: 0,
      sharePerPerson: 0,
      balances: [],
    };
  }

  const validExpenses = Array.isArray(expenses)
    ? expenses.filter((e) => e && Number(e.amount) > 0)
    : [];

  const total = roundToTwo(
    validExpenses.reduce((sum, exp) => sum + Number(exp.amount), 0)
  );

  const sharePerPerson = roundToTwo(total / members.length);

  const paidMap = new Map(members.map((m) => [m, 0]));
  const shareMap = new Map(members.map((m) => [m, 0]));

  for (const exp of validExpenses) {
    const amount = Number(exp.amount);

    if (paidMap.has(exp.paidBy)) {
      paidMap.set(exp.paidBy, paidMap.get(exp.paidBy) + amount);
    }

    // Use custom sharedBy if provided and valid; otherwise split equally among all members
    const customSharers = Array.isArray(exp.sharedBy)
      ? exp.sharedBy.filter((name) => shareMap.has(name))
      : [];
    const sharers = customSharers.length > 0 ? customSharers : members;

    const perSharer = amount / sharers.length;
    for (const sharer of sharers) {
      shareMap.set(sharer, shareMap.get(sharer) + perSharer);
    }
  }

  const balances = members.map((name) => {
    const paid = roundToTwo(paidMap.get(name) || 0);
    const share = roundToTwo(shareMap.get(name) || 0);
    const balance = roundToTwo(paid - share);
    return { name, paid, share, balance };
  });

  return {
    total,
    sharePerPerson,
    balances,
  };
}

/**
 * Pure function to calculate minimal settlement payments ("who pays whom, and how much").
 *
 * @param {string[]} members - Array of member names in the group.
 * @param {Array<{amount: number, paidBy: string, sharedBy?: string[]}>} expenses - Group expenses.
 * @returns {Array<{from: string, to: string, amount: number}>} List of settlement payments.
 */
export function calculateSettlements(members = [], expenses = []) {
  const { balances } = computeGroupBalances(members, expenses);
  if (balances.length < 2) {
    return [];
  }

  // Work on mutable copies of balances, ignoring sub-cent leftovers (< 0.01)
  const working = balances.map((b) => ({
    name: b.name,
    balance: Math.abs(b.balance) < 0.01 ? 0 : b.balance,
  }));

  const payments = [];

  // Greedy matching: biggest debtor pays biggest creditor until all balances settle
  while (true) {
    const creditors = working
      .filter((p) => p.balance >= 0.01)
      .sort((a, b) => b.balance - a.balance);

    const debtors = working
      .filter((p) => p.balance <= -0.01)
      .sort((a, b) => a.balance - b.balance); // most negative first

    if (creditors.length === 0 || debtors.length === 0) {
      break;
    }

    const creditor = creditors[0];
    const debtor = debtors[0];

    const paymentAmount = roundToTwo(
      Math.min(creditor.balance, Math.abs(debtor.balance))
    );

    if (paymentAmount < 0.01) {
      break;
    }

    payments.push({
      from: debtor.name,
      to: creditor.name,
      amount: paymentAmount,
    });

    creditor.balance = roundToTwo(creditor.balance - paymentAmount);
    debtor.balance = roundToTwo(debtor.balance + paymentAmount);

    if (Math.abs(creditor.balance) < 0.01) creditor.balance = 0;
    if (Math.abs(debtor.balance) < 0.01) debtor.balance = 0;
  }

  return payments;
}

/**
 * Full settlement summary helper for the API route.
 */
export function calculateSettlementSummary(members = [], expenses = []) {
  const summary = computeGroupBalances(members, expenses);
  const payments = calculateSettlements(members, expenses);
  return {
    ...summary,
    payments,
  };
}
