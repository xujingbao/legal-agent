import express from 'express';
import { chatService } from '../services/chatService.js';

const router = express.Router();

// 对话接口（SSE流式）
router.post('/', async (req, res) => {
  try {
    const { message, caseId } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // 设置SSE响应头
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('Access-Control-Allow-Origin', process.env.CORS_ORIGIN || '*');

    // 处理流式对话
    await chatService.handleStreamingChat(message, caseId, res);

  } catch (error) {
    console.error('Chat error:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: error.message });
    } else {
      res.write(`data: ${JSON.stringify({ type: 'error', content: error.message })}\n\n`);
      res.end();
    }
  }
});

export default router;

