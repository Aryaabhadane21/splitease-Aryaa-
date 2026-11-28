import express from 'express';
import mongoose from 'mongoose';
import Expense from '../models/Expense.js';
import Person from '../models/Person.js';

const router = express.Router();

// GET /api/expenses - List all expenses, newest first
router.get('/', async (req, res) => {
  try {
    const expenses = await Expense.find().sort({ date: -1, createdAt: -1 });
    res.status(200).json(expenses);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch expenses: ' + error.message });
  }
});

// POST /api/expenses - Add an expense { description, amount, paidBy }
router.post('/', async (req, res) => {
  try {
    const { description, amount, paidBy, sharedBy, date } = req.body;

    // Validation 1: Description
    if (!description || typeof description !== 'string' || !description.trim()) {
      return res.status(400).json({ error: 'Description is required' });
    }

    // Validation 2: Amount must be above 0
    const parsedAmount = Number(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({ error: 'Amount must be a number greater than 0' });
    }

    // Validation 3: PaidBy required & must be an existing person in DB
    if (!paidBy || typeof paidBy !== 'string' || !paidBy.trim()) {
      return res.status(400).json({ error: 'Payer (paidBy) is required' });
    }

    const trimmedPayer = paidBy.trim();
    const payerExists = await Person.findOne({
      name: { $regex: new RegExp(`^${trimmedPayer}$`, 'i') },
    });
    if (!payerExists) {
      return res.status(400).json({
        error: `Unknown person: "${trimmedPayer}" is not a registered group member`,
      });
    }

    const newExpense = await Expense.create({
      description: description.trim(),
      amount: parsedAmount,
      paidBy: payerExists.name, // normalize casing with DB record
      sharedBy: Array.isArray(sharedBy) && sharedBy.length > 0 ? sharedBy : [payerExists.name],
      date: date ? new Date(date) : new Date(),
    });

    res.status(201).json(newExpense);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// PUT /api/expenses/:id - Edit an expense
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ error: 'Expense not found (invalid ID format)' });
    }

    const expense = await Expense.findById(id);
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    const { description, amount, paidBy, sharedBy, date } = req.body;

    // Validate updates if provided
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
      if (typeof paidBy !== 'string' || !paidBy.trim()) {
        return res.status(400).json({ error: 'Payer cannot be empty' });
      }
      const trimmedPayer = paidBy.trim();
      const payerExists = await Person.findOne({
        name: { $regex: new RegExp(`^${trimmedPayer}$`, 'i') },
      });
      if (!payerExists) {
        return res.status(400).json({
          error: `Unknown person: "${trimmedPayer}" is not a registered group member`,
        });
      }
      expense.paidBy = payerExists.name;
    }

    if (sharedBy !== undefined && Array.isArray(sharedBy)) {
      expense.sharedBy = sharedBy;
    }

    if (date !== undefined) {
      expense.date = new Date(date);
    }

    const updated = await expense.save();
    res.status(200).json(updated);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// DELETE /api/expenses/:id - Delete an expense
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ error: 'Expense not found (invalid ID format)' });
    }

    const expense = await Expense.findByIdAndDelete(id);
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    res.status(200).json({
      message: 'Expense deleted successfully',
      deletedExpense: expense,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete expense: ' + error.message });
  }
});

export default router;
