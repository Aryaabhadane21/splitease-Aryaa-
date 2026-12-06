import express from 'express';
import mongoose from 'mongoose';
import Group from '../models/Group.js';
import Expense from '../models/Expense.js';
import { protect } from '../middleware/auth.js';
import { calculateSettlementSummary, roundToTwo } from '../utils/settlements.js';

const router = express.Router();

// All group routes are protected and require a valid JWT token
router.use(protect);

// GET /api/groups - List only logged-in user's groups
router.get('/', async (req, res) => {
  try {
    const groups = await Group.find({ owner: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json(groups);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch groups: ' + error.message });
  }
});

// POST /api/groups - Create a group { name, members }
router.post('/', async (req, res) => {
  try {
    const { name, members } = req.body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'Group name is required' });
    }

    if (!Array.isArray(members)) {
      return res.status(400).json({ error: 'Members must be an array of names' });
    }

    // Clean and validate members
    const cleanedMembers = members
      .map((m) => (typeof m === 'string' ? m.trim() : ''))
      .filter((m) => m.length > 0);

    // Check unique member names within the group
    const uniqueMembers = [...new Set(cleanedMembers.map((m) => m.toLowerCase()))];
    if (uniqueMembers.length !== cleanedMembers.length) {
      return res.status(400).json({ error: 'Member names in a group must be unique' });
    }

    if (cleanedMembers.length < 2 || cleanedMembers.length > 6) {
      return res.status(400).json({ error: 'A group must have between 2 and 6 members' });
    }

    const group = await Group.create({
      name: name.trim(),
      owner: req.user._id,
      members: cleanedMembers,
    });

    res.status(201).json(group);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// PUT /api/groups/:id - Stretch Goal: Rename group or update members
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const group = await Group.findOne({ _id: id, owner: req.user._id });
    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const { name, members } = req.body;

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({ error: 'Group name cannot be empty' });
      }
      group.name = name.trim();
    }

    if (members !== undefined) {
      if (!Array.isArray(members) || members.length < 2 || members.length > 6) {
        return res.status(400).json({ error: 'Members must be between 2 and 6 people' });
      }
      const cleaned = members.map((m) => (typeof m === 'string' ? m.trim() : '')).filter(Boolean);
      group.members = cleaned;
    }

    const updated = await group.save();
    res.status(200).json(updated);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// DELETE /api/groups/:id - Delete group and all its expenses
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ error: 'Group not found' });
    }

    // Must belong to logged-in user, else 404
    const group = await Group.findOne({ _id: id, owner: req.user._id });
    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    // Cascade delete group expenses
    const deletedExpenses = await Expense.deleteMany({ group: group._id });
    await Group.findByIdAndDelete(group._id);

    res.status(200).json({
      message: `Group "${group.name}" and ${deletedExpenses.deletedCount} expenses deleted successfully`,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete group: ' + error.message });
  }
});

// --- EXPENSES UNDER A GROUP ---

// GET /api/groups/:id/expenses - List a group's expenses
router.get('/:id/expenses', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ error: 'Group not found' });
    }

    // Check ownership
    const group = await Group.findOne({ _id: id, owner: req.user._id });
    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const expenses = await Expense.find({ group: group._id }).sort({ date: -1, createdAt: -1 });
    res.status(200).json(expenses);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch expenses: ' + error.message });
  }
});

// POST /api/groups/:id/expenses - Add an expense (paidBy must be a member)
router.post('/:id/expenses', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const group = await Group.findOne({ _id: id, owner: req.user._id });
    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const { description, amount, paidBy, sharedBy, date } = req.body;

    // Validation 1: Description
    if (!description || typeof description !== 'string' || !description.trim()) {
      return res.status(400).json({ error: 'Description is required' });
    }

    // Validation 2: Amount must be > 0
    const parsedAmount = Number(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({ error: 'Amount must be greater than 0' });
    }

    // Validation 3: paidBy must be a member of this group
    if (!paidBy || typeof paidBy !== 'string' || !paidBy.trim()) {
      return res.status(400).json({ error: 'Payer (paidBy) is required' });
    }

    const trimmedPayer = paidBy.trim();
    const isMember = group.members.some(
      (m) => m.toLowerCase() === trimmedPayer.toLowerCase()
    );

    if (!isMember) {
      return res.status(400).json({
        error: `"${trimmedPayer}" is not a member of group "${group.name}". Members are: ${group.members.join(', ')}`,
      });
    }

    // Normalize payer name casing from group record
    const matchedMemberName = group.members.find(
      (m) => m.toLowerCase() === trimmedPayer.toLowerCase()
    );

    const newExpense = await Expense.create({
      group: group._id,
      description: description.trim(),
      amount: parsedAmount,
      paidBy: matchedMemberName,
      sharedBy: Array.isArray(sharedBy) && sharedBy.length > 0 ? sharedBy : group.members,
      date: date ? new Date(date) : new Date(),
    });

    if (group.settledPayments?.length) {
      group.settledPayments = [];
      await group.save();
    }

    res.status(201).json(newExpense);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// PUT /api/groups/:id/expenses/:expenseId - Edit an expense
router.put('/:id/expenses/:expenseId', async (req, res) => {
  try {
    const { id, expenseId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(expenseId)) {
      return res.status(404).json({ error: 'Group or expense not found' });
    }

    const group = await Group.findOne({ _id: id, owner: req.user._id });
    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const expense = await Expense.findOne({ _id: expenseId, group: group._id });
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    const { description, amount, paidBy, sharedBy, date } = req.body;

    if (description !== undefined) {
      if (typeof description !== 'string' || !description.trim()) {
        return res.status(400).json({ error: 'Description cannot be empty' });
      }
      expense.description = description.trim();
    }

    if (amount !== undefined) {
      const parsedAmount = Number(amount);
      if (isNaN(parsedAmount) || parsedAmount <= 0) {
        return res.status(400).json({ error: 'Amount must be greater than 0' });
      }
      expense.amount = parsedAmount;
    }

    if (paidBy !== undefined) {
      const trimmedPayer = paidBy.trim();
      const isMember = group.members.some(
        (m) => m.toLowerCase() === trimmedPayer.toLowerCase()
      );
      if (!isMember) {
        return res.status(400).json({
          error: `Payer "${trimmedPayer}" is not a member of this group`,
        });
      }
      expense.paidBy = group.members.find(
        (m) => m.toLowerCase() === trimmedPayer.toLowerCase()
      );
    }

    if (sharedBy !== undefined && Array.isArray(sharedBy)) {
      expense.sharedBy = sharedBy;
    }

    if (date !== undefined) {
      expense.date = new Date(date);
    }

    const updated = await expense.save();

    if (group.settledPayments?.length) {
      group.settledPayments = [];
      await group.save();
    }

    res.status(200).json(updated);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// DELETE /api/groups/:id/expenses/:expenseId - Delete an expense
router.delete('/:id/expenses/:expenseId', async (req, res) => {
  try {
    const { id, expenseId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(expenseId)) {
      return res.status(404).json({ error: 'Group or expense not found' });
    }

    const group = await Group.findOne({ _id: id, owner: req.user._id });
    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const expense = await Expense.findOneAndDelete({ _id: expenseId, group: group._id });
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    if (group.settledPayments?.length) {
      group.settledPayments = [];
      await group.save();
    }

    res.status(200).json({ message: 'Expense deleted successfully', deletedExpense: expense });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete expense: ' + error.message });
  }
});

// --- SETTLEMENTS FOR A GROUP ---

// GET /api/groups/:id/settlements - Compute group total, sharePerPerson, balances, and payments
router.get('/:id/settlements', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const group = await Group.findOne({ _id: id, owner: req.user._id });
    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const expenses = await Expense.find({ group: group._id });
    const summary = calculateSettlementSummary(group.members, expenses);

    const paidSet = new Set(
      (group.settledPayments || []).map(
        (sp) => `${sp.from}::${sp.to}::${roundToTwo(sp.amount)}`
      )
    );

    const paymentsWithStatus = summary.payments.map((p) => ({
      ...p,
      isPaid: paidSet.has(`${p.from}::${p.to}::${roundToTwo(p.amount)}`),
    }));

    res.status(200).json({
      total: summary.total,
      sharePerPerson: summary.sharePerPerson,
      balances: summary.balances,
      payments: paymentsWithStatus,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to compute settlements: ' + error.message });
  }
});

// POST /api/groups/:id/settlements/mark-paid - Stretch goal: toggle "Mark as paid" for a payment
router.post('/:id/settlements/mark-paid', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const group = await Group.findOne({ _id: id, owner: req.user._id });
    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const { from, to, amount } = req.body;
    const roundedAmount = roundToTwo(amount);

    if (!from || !to || isNaN(roundedAmount) || roundedAmount < 0.01) {
      return res.status(400).json({ error: 'Valid from, to, and positive amount are required' });
    }

    const existingIdx = (group.settledPayments || []).findIndex(
      (sp) =>
        sp.from === from &&
        sp.to === to &&
        roundToTwo(sp.amount) === roundedAmount
    );

    let isPaid = false;
    if (existingIdx >= 0) {
      group.settledPayments.splice(existingIdx, 1);
      isPaid = false;
    } else {
      group.settledPayments.push({ from, to, amount: roundedAmount });
      isPaid = true;
    }

    await group.save();

    res.status(200).json({
      from,
      to,
      amount: roundedAmount,
      isPaid,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update settlement status: ' + error.message });
  }
});

export default router;
