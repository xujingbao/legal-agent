import db from '../db/index.js';

export class ChatHistory {
  static create(data) {
    const { case_id, role, content, function_calls } = data;
    
    const stmt = db.prepare(`
      INSERT INTO chat_history (case_id, role, content, function_calls)
      VALUES (?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      case_id || null,
      role,
      content,
      function_calls ? JSON.stringify(function_calls) : null
    );
    
    return this.getById(result.lastInsertRowid);
  }

  static getById(id) {
    const stmt = db.prepare('SELECT * FROM chat_history WHERE id = ?');
    const row = stmt.get(id);
    
    if (!row) return null;
    
    return {
      ...row,
      function_calls: row.function_calls ? JSON.parse(row.function_calls) : null
    };
  }

  static getByCaseId(caseId, limit = 50) {
    const stmt = db.prepare(`
      SELECT * FROM chat_history 
      WHERE case_id = ?
      ORDER BY created_at ASC
      LIMIT ?
    `);
    const rows = stmt.all(caseId, limit);
    
    return rows.map(row => ({
      ...row,
      function_calls: row.function_calls ? JSON.parse(row.function_calls) : null
    }));
  }

  static getRecent(limit = 20) {
    const stmt = db.prepare(`
      SELECT * FROM chat_history 
      ORDER BY created_at DESC
      LIMIT ?
    `);
    const rows = stmt.all(limit);
    
    return rows.map(row => ({
      ...row,
      function_calls: row.function_calls ? JSON.parse(row.function_calls) : null
    }));
  }
}

