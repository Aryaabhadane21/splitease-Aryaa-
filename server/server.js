import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import peopleRoutes from './routes/people.js';
import expensesRoutes from './routes/expenses.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from current directory or parent directory
dotenv.config({ path: path.resolve(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 5001;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/spliteasy';

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/people', peopleRoutes);
app.use('/api/expenses', expensesRoutes);

// Root route
app.get('/', (req, res) => {
  res.status(200).json({
    message: '🚀 SplitEasy API server is running!',
    health: '/api/health',
    endpoints: {
      people: '/api/people',
      expenses: '/api/expenses',
    },
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

// Fallback 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({ error: `Cannot ${req.method} ${req.originalUrl}` });
});

// Connect to MongoDB and start server
async function startServer() {
  try {
    console.log(`Connecting to MongoDB at: ${MONGO_URI.replace(/\/\/.*@/, '//***:***@')} ...`);
    await mongoose.connect(MONGO_URI);
    console.log('✅ Successfully connected to MongoDB database!');

    app.listen(PORT, () => {
      console.log(`🚀 SplitEasy API server is running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Failed to connect to MongoDB:', error.message);
    console.error('Please verify your MONGO_URI in server/.env');
    // Start HTTP server anyway so API returns clear database connection error instead of failing outright
    app.listen(PORT, () => {
      console.log(`⚠️ SplitEasy API server running on port ${PORT} (Database offline)`);
    });
  }
}

startServer();

export default app;
