import express from 'express';
import { generateGeminiText } from '../services/geminiService';

const router = express.Router();

router.post('/generate', async (req, res, next) => {
  try {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';

    if (!prompt) {
      return res.status(400).json({ error: 'prompt is required' });
    }

    const result = await generateGeminiText(prompt);
    return res.json(result);
  } catch (error) {
    return next(error);
  }
});

export default router;
