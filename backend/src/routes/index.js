import { answerQueryQdrant } from '../services/ragService.js'; // Qdrant-based answer function

/**
 * Register API routes on the given Express app.
 * @param {import('express').Express} app
 */
export default function registerRoutes(app) {
  // POST /api/ask route
  app.post('/api/ask', async (req, res) => {
    try {
      const { question, topK } = req.body;
      if (!question) {
        return res.status(400).json({ error: 'Missing question in request body.' });
      }
      const answer = await answerQueryQdrant('callcenteraiagent', question, topK || 5);
      res.json({ answer });
    } catch (err) {
      console.error('Error in /api/ask:', err);
      res.status(500).json({ error: 'Failed to generate answer.' });
    }
  });
}
