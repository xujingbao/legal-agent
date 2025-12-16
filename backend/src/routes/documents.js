import express from 'express';
import { Document } from '../models/Document.js';

const router = express.Router();

// 获取材料详情
router.get('/:id', (req, res) => {
  try {
    const document = Document.getById(parseInt(req.params.id));
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }
    res.json({ success: true, document });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

