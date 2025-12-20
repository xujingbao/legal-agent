import express from 'express';
import { UserProfile } from '../models/UserProfile.js';

const router = express.Router();

// 获取所有用户信息
router.get('/', (req, res) => {
  try {
    const profile = UserProfile.getAll();
    res.json({ success: true, profile });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 获取特定分类的信息
router.get('/:category', (req, res) => {
  try {
    const { category } = req.params;
    const profile = UserProfile.getByCategory(category);
    res.json({ success: true, profile });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 更新用户信息
router.put('/', (req, res) => {
  try {
    const { profile } = req.body;
    if (!profile || typeof profile !== 'object') {
      return res.status(400).json({ error: 'Invalid profile data' });
    }
    
    const updated = UserProfile.updateProfile(profile);
    res.json({ success: true, profile: updated });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 更新特定字段
router.put('/:category/:field', (req, res) => {
  try {
    const { category, field } = req.params;
    const { value } = req.body;
    
    UserProfile.upsert(category, field, value || '');
    const profile = UserProfile.getByCategory(category);
    res.json({ success: true, profile });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 删除特定字段
router.delete('/:category/:field', (req, res) => {
  try {
    const { category, field } = req.params;
    UserProfile.delete(category, field);
    res.json({ success: true, message: 'Field deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

