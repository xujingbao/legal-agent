import db from '../db/index.js';

export class Document {
  static create(data) {
    const { case_id, doc_type, title, content } = data;
    
    // 获取当前最大版本号
    const maxVersionStmt = db.prepare(`
      SELECT MAX(version) as max_version 
      FROM documents 
      WHERE case_id = ? AND doc_type = ?
    `);
    const { max_version } = maxVersionStmt.get(case_id, doc_type) || { max_version: 0 };
    const version = (max_version || 0) + 1;
    
    const stmt = db.prepare(`
      INSERT INTO documents (case_id, doc_type, title, content, version)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(case_id, doc_type, title || null, content, version);
    
    return this.getById(result.lastInsertRowid);
  }

  static getById(id) {
    const stmt = db.prepare('SELECT * FROM documents WHERE id = ?');
    return stmt.get(id);
  }

  static getByCaseId(caseId) {
    const stmt = db.prepare(`
      SELECT * FROM documents 
      WHERE case_id = ? 
      ORDER BY created_at DESC
    `);
    return stmt.all(caseId);
  }

  static update(id, content) {
    const doc = this.getById(id);
    if (!doc) return null;
    
    // 创建新版本
    return this.create({
      case_id: doc.case_id,
      doc_type: doc.doc_type,
      title: doc.title,
      content
    });
  }

  static getVersions(caseId, docType) {
    const stmt = db.prepare(`
      SELECT * FROM documents 
      WHERE case_id = ? AND doc_type = ?
      ORDER BY version DESC
    `);
    return stmt.all(caseId, docType);
  }
}

