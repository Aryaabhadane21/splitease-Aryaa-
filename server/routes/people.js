import express from 'express';
import mongoose from 'mongoose';
import Person from '../models/Person.js';
import Expense from '../models/Expense.js';

const router = express.Router();

// GET /api/people - List all people
router.get('/', async (req, res) => {
  try {
    const people = await Person.find().sort({ createdAt: 1 });
    res.status(200).json(people);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch people: ' + error.message });
  }
});

// POST /api/people - Add a person { name }. Reject duplicates.
router.post('/', async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'A valid non-empty name is required' });
    }

    const trimmedName = name.trim();

    // Check for duplicate name (case-insensitive)
    const existing = await Person.findOne({
      name: { $regex: new RegExp(`^${trimmedName}$`, 'i') },
    });
    if (existing) {
      return res.status(400).json({ error: `Person with name "${trimmedName}" already exists` });
    }

    const person = await Person.create({ name: trimmedName });
    res.status(201).json(person);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// DELETE /api/people/:id - Remove a person and their expenses
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ error: 'Person not found (invalid ID format)' });
    }

    const person = await Person.findById(id);
    if (!person) {
      return res.status(404).json({ error: 'Person not found' });
    }

    // Cascade delete: remove expenses paid by this person
    const deletedExpenses = await Expense.deleteMany({ paidBy: person.name });

    // Also update any sharedBy arrays if present
    await Expense.updateMany(
      { sharedBy: person.name },
      { $pull: { sharedBy: person.name } }
    );

    await Person.findByIdAndDelete(id);

    res.status(200).json({
      message: `Person "${person.name}" and ${deletedExpenses.deletedCount} associated expenses deleted successfully`,
      deletedPerson: person,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete person: ' + error.message });
  }
});

export default router;
