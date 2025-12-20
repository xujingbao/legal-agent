import db from '../db/index.js';

export class UserProfile {
  // 获取所有用户信息，按分类组织
  static getAll() {
    const stmt = db.prepare('SELECT * FROM user_profile ORDER BY category, field_name');
    const rows = stmt.all();
    
    // 按分类组织数据
    const grouped = {};
    rows.forEach(row => {
      if (!grouped[row.category]) {
        grouped[row.category] = {};
      }
      grouped[row.category][row.field_name] = row.field_value;
    });
    
    return grouped;
  }

  // 获取特定分类的信息
  static getByCategory(category) {
    const stmt = db.prepare('SELECT * FROM user_profile WHERE category = ? ORDER BY field_name');
    const rows = stmt.all(category);
    
    const result = {};
    rows.forEach(row => {
      result[row.field_name] = row.field_value;
    });
    
    return result;
  }

  // 更新或创建用户信息字段
  static upsert(category, fieldName, fieldValue) {
    const stmt = db.prepare(`
      INSERT INTO user_profile (category, field_name, field_value, updated_at)
      VALUES (?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(category, field_name) 
      DO UPDATE SET field_value = ?, updated_at = CURRENT_TIMESTAMP
    `);
    
    stmt.run(category, fieldName, fieldValue, fieldValue);
    
    return this.getByCategory(category);
  }

  // 批量更新用户信息
  static updateProfile(profileData) {
    // profileData 格式: { category: { fieldName: value, ... }, ... }
    const transaction = db.transaction(() => {
      for (const [category, fields] of Object.entries(profileData)) {
        for (const [fieldName, fieldValue] of Object.entries(fields)) {
          this.upsert(category, fieldName, fieldValue || '');
        }
      }
    });
    
    transaction();
    return this.getAll();
  }

  // 删除特定字段
  static delete(category, fieldName) {
    const stmt = db.prepare('DELETE FROM user_profile WHERE category = ? AND field_name = ?');
    stmt.run(category, fieldName);
    return true;
  }

  // 删除整个分类
  static deleteCategory(category) {
    const stmt = db.prepare('DELETE FROM user_profile WHERE category = ?');
    stmt.run(category);
    return true;
  }

  // 获取格式化的用户信息文本（用于上下文）
  static getFormattedContext() {
    const profile = this.getAll();
    
    if (Object.keys(profile).length === 0) {
      return null;
    }
    
    let context = '用户个人信息：\n';
    
    for (const [category, fields] of Object.entries(profile)) {
      context += `\n【${category}】\n`;
      for (const [fieldName, fieldValue] of Object.entries(fields)) {
        if (fieldValue) {
          context += `${fieldName}：${fieldValue}\n`;
        }
      }
    }
    
    return context;
  }
}

