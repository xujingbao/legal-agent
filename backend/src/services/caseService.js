import { Case } from '../models/Case.js';
import db from '../db/index.js';

export const caseService = {
  createCase(data) {
    return Case.create(data);
  },

  getCase(id) {
    return Case.getById(id);
  },

  listCases(filters = {}) {
    return Case.getAll(filters);
  },

  updateCase(id, field, value) {
    const caseData = Case.getById(id);
    if (!caseData) {
      throw new Error('Case not found');
    }

    const oldValue = caseData[field];
    
    // 处理特殊字段
    let updateData = {};
    if (field === 'parties_info' || field === 'evidence_list') {
      // 如果是JSON字段，需要解析和合并
      const current = caseData[field] || (field === 'parties_info' ? [] : []);
      if (Array.isArray(current)) {
        updateData[field] = [...current, JSON.parse(value)];
      } else {
        updateData[field] = JSON.parse(value);
      }
    } else {
      updateData[field] = value;
    }

    const updated = Case.update(id, updateData);

    // 记录更新
    const stmt = db.prepare(`
      INSERT INTO case_updates (case_id, update_type, description, old_value, new_value)
      VALUES (?, ?, ?, ?, ?)
    `);
    stmt.run(
      id,
      '信息更新',
      `更新了${field}字段`,
      JSON.stringify(oldValue),
      JSON.stringify(updateData[field])
    );

    return updated;
  },

  addCaseInfo(id, infoType, content) {
    const caseData = Case.getById(id);
    if (!caseData) {
      throw new Error('Case not found');
    }

    let updateData = {};
    
    switch (infoType) {
      case 'party':
        const parties = caseData.parties_info || [];
        parties.push(JSON.parse(content));
        updateData.parties_info = parties;
        break;
      case 'evidence':
        const evidence = caseData.evidence_list || [];
        evidence.push(JSON.parse(content));
        updateData.evidence_list = evidence;
        break;
      case 'detail':
        const details = caseData.case_details || '';
        updateData.case_details = details ? `${details}\n\n${content}` : content;
        break;
      default:
        throw new Error(`Unknown info type: ${infoType}`);
    }

    const updated = Case.update(id, updateData);

    // 记录更新
    const stmt = db.prepare(`
      INSERT INTO case_updates (case_id, update_type, description, old_value, new_value)
      VALUES (?, ?, ?, ?, ?)
    `);
    stmt.run(
      id,
      '信息添加',
      `添加了${infoType}信息`,
      null,
      content
    );

    return updated;
  }
};

