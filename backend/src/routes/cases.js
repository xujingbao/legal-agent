import express from 'express';
import { Case } from '../models/Case.js';
import { Document } from '../models/Document.js';
import { ChatHistory } from '../models/ChatHistory.js';
import { contextService } from '../services/contextService.js';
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

// 获取案件活动记录 (case_updates)
router.get('/:id/updates', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const limit = parseInt(req.query.limit) || 50;
    const stmt = db.prepare(`
      SELECT * FROM case_updates
      WHERE case_id = ?
      ORDER BY created_at DESC
      LIMIT ?
    `);
    const updates = stmt.all(id, limit);
    res.json({ success: true, updates });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 获取案件完整度分析
router.get('/:id/completeness', (req, res) => {
  try {
    const caseData = Case.getById(parseInt(req.params.id));
    if (!caseData) {
      return res.status(404).json({ error: 'Case not found' });
    }
    const completeness = contextService.analyzeCaseCompleteness(caseData);
    res.json({ success: true, completeness });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 结案
router.patch('/:id/close', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const caseData = Case.getById(id);
    
    if (!caseData) {
      return res.status(404).json({ error: 'Case not found' });
    }
    
    if (caseData.status === '已完成') {
      return res.status(400).json({ error: 'Case is already closed' });
    }
    
    // 更新案件状态为已完成
    const updated = Case.update(id, { status: '已完成' });
    
    // 记录更新
    const insertUpdateStmt = db.prepare(`
      INSERT INTO case_updates (case_id, update_type, description, old_value, new_value)
      VALUES (?, ?, ?, ?, ?)
    `);
    insertUpdateStmt.run(
      id,
      'status_change',
      '案件已结案',
      caseData.status,
      '已完成'
    );
    
    res.json({ success: true, case: updated });
  } catch (error) {
    console.error('Close case error:', error);
    res.status(500).json({ error: error.message || 'Failed to close case' });
  }
});

// 删除案件
router.delete('/:id', (req, res) => {
  const id = parseInt(req.params.id);
  
  // 使用事务确保原子性
  const deleteTransaction = db.transaction(() => {
    // 检查案件是否存在
    const caseData = Case.getById(id);
    if (!caseData) {
      throw new Error('Case not found');
    }
    
    // 删除关联的摘要缓存
    const deleteSummariesStmt = db.prepare('DELETE FROM conversation_summaries WHERE case_id = ?');
    deleteSummariesStmt.run(id);
    
    // 删除关联的更新记录
    const deleteUpdatesStmt = db.prepare('DELETE FROM case_updates WHERE case_id = ?');
    deleteUpdatesStmt.run(id);
    
    // 删除关联的对话历史
    const deleteHistoryStmt = db.prepare('DELETE FROM chat_history WHERE case_id = ?');
    deleteHistoryStmt.run(id);
    
    // 删除关联的材料
    const deleteDocumentsStmt = db.prepare('DELETE FROM documents WHERE case_id = ?');
    deleteDocumentsStmt.run(id);
    
    // 最后删除案件
    Case.delete(id);
  });
  
  try {
    deleteTransaction();
    res.json({ success: true, message: 'Case deleted successfully' });
  } catch (error) {
    console.error('Delete case error:', error);
    res.status(500).json({ error: error.message || 'Failed to delete case' });
  }
});

export default router;

