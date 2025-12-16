import express from 'express';
import { Case } from '../models/Case.js';
import { Document } from '../models/Document.js';
import { ChatHistory } from '../models/ChatHistory.js';
import db from '../db/index.js';

const router = express.Router();

// 获取案件列表
router.get('/', (req, res) => {
  try {
    const { status, case_type } = req.query;
    const cases = Case.getAll({ status, case_type });
    res.json({ success: true, cases });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 获取案件详情
router.get('/:id', (req, res) => {
  try {
    const caseData = Case.getById(parseInt(req.params.id));
    if (!caseData) {
      return res.status(404).json({ error: 'Case not found' });
    }
    res.json({ success: true, case: caseData });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 获取案件对话历史
router.get('/:id/history', (req, res) => {
  try {
    const history = ChatHistory.getByCaseId(parseInt(req.params.id));
    res.json({ success: true, history });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 获取案件材料列表
router.get('/:id/documents', (req, res) => {
  try {
    const documents = Document.getByCaseId(parseInt(req.params.id));
    res.json({ success: true, documents });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

