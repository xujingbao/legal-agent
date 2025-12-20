import db from '../db/index.js';

export class Case {
  static create(data) {
    const { title, case_type, background, parties_info, case_details, case_timeline, evidence_list, status = '进行中' } = data;
    
    const stmt = db.prepare(`
      INSERT INTO cases (title, case_type, background, parties_info, case_details, case_timeline, evidence_list, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      title,
      case_type || null,
      background || null,
      parties_info ? JSON.stringify(parties_info) : null,
      case_details || null,
      case_timeline ? JSON.stringify(case_timeline) : null,
      evidence_list ? JSON.stringify(evidence_list) : null,
      status
    );
    
    return this.getById(result.lastInsertRowid);
  }

  static getById(id) {
    const stmt = db.prepare('SELECT * FROM cases WHERE id = ?');
    const row = stmt.get(id);
    
    if (!row) return null;
    
    return {
      ...row,
      parties_info: row.parties_info ? JSON.parse(row.parties_info) : null,
      evidence_list: row.evidence_list ? JSON.parse(row.evidence_list) : null,
      case_timeline: row.case_timeline ? JSON.parse(row.case_timeline) : null
    };
  }

  static getAll(filters = {}) {
    let query = 'SELECT * FROM cases WHERE 1=1';
    const params = [];
    
    if (filters.status) {
      query += ' AND status = ?';
      params.push(filters.status);
    }
    
    if (filters.case_type) {
      query += ' AND case_type = ?';
      params.push(filters.case_type);
    }
    
    query += ' ORDER BY created_at DESC';
    
    const stmt = db.prepare(query);
    const rows = stmt.all(...params);
    
    return rows.map(row => ({
      ...row,
      parties_info: row.parties_info ? JSON.parse(row.parties_info) : null,
      evidence_list: row.evidence_list ? JSON.parse(row.evidence_list) : null,
      case_timeline: row.case_timeline ? JSON.parse(row.case_timeline) : null
    }));
  }

  static update(id, data) {
    const fields = [];
    const values = [];
    
    if (data.title !== undefined) {
      fields.push('title = ?');
      values.push(data.title);
    }
    if (data.case_type !== undefined) {
      fields.push('case_type = ?');
      values.push(data.case_type);
    }
    if (data.background !== undefined) {
      fields.push('background = ?');
      values.push(data.background);
    }
    if (data.parties_info !== undefined) {
      fields.push('parties_info = ?');
      values.push(JSON.stringify(data.parties_info));
    }
    if (data.case_details !== undefined) {
      fields.push('case_details = ?');
      values.push(data.case_details);
    }
    if (data.case_timeline !== undefined) {
      fields.push('case_timeline = ?');
      values.push(data.case_timeline ? JSON.stringify(data.case_timeline) : null);
    }
    if (data.evidence_list !== undefined) {
      fields.push('evidence_list = ?');
      values.push(JSON.stringify(data.evidence_list));
    }
    if (data.status !== undefined) {
      fields.push('status = ?');
      values.push(data.status);
    }
    
    if (fields.length === 0) {
      return this.getById(id);
    }
    
    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);
    
    const stmt = db.prepare(`UPDATE cases SET ${fields.join(', ')} WHERE id = ?`);
    stmt.run(...values);
    
    return this.getById(id);
  }

  static delete(id) {
    const stmt = db.prepare('DELETE FROM cases WHERE id = ?');
    stmt.run(id);
    return true;
  }
}

