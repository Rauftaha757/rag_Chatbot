// Load environment variables from .env
import 'dotenv/config';

import express from 'express';
import registerRoutes from './routes/index.js'; // ✅ Import the default export from routes

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware to parse JSON request bodies
app.use(express.json());

// Register your application routes
registerRoutes(app);

// Health check route
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'InsuranceBot backend is running.' });
});

// Start the Express server
app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
});
