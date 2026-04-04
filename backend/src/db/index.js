import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 确保数据目录存在
import { mkdirSync } from 'fs';
const dbDir = path.join(__dirname, '../../data');
mkdirSync(dbDir, { recursive: true });

const dbPath = process.env.DB_PATH || path.join(dbDir, 'legal-agent.db');
const db = new Database(dbPath);

// 启用外键约束
db.pragma('foreign_keys = ON');

// 初始化数据库表
function initDatabase() {
  // cases 表：案件主表
  db.exec(`
    CREATE TABLE IF NOT EXISTS cases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      case_type TEXT,
      background TEXT,
      parties_info TEXT,
      case_details TEXT,
      case_timeline TEXT,
      evidence_list TEXT,
      status TEXT DEFAULT '进行中',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);
  
  // 如果 case_timeline 列不存在，添加它
  try {
    db.exec(`ALTER TABLE cases ADD COLUMN case_timeline TEXT;`);
  } catch (e) {
    // 列已存在，忽略错误
  }

  // documents 表：诉讼材料表
  db.exec(`
    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      case_id INTEGER NOT NULL,
      doc_type TEXT NOT NULL,
      title TEXT,
      content TEXT,
      version INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (case_id) REFERENCES cases(id)
    );
  `);

  // chat_history 表：对话历史
  db.exec(`
    CREATE TABLE IF NOT EXISTS chat_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      case_id INTEGER,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      function_calls TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (case_id) REFERENCES cases(id)
    );
  `);

  // case_updates 表：案件更新记录
  db.exec(`
    CREATE TABLE IF NOT EXISTS case_updates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      case_id INTEGER NOT NULL,
      update_type TEXT,
      description TEXT,
      old_value TEXT,
      new_value TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (case_id) REFERENCES cases(id)
    );
  `);

  // user_profile 表：用户个人信息（作为案件上下文）
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_profile (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL,
      field_name TEXT NOT NULL,
      field_value TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(category, field_name)
    );
  `);

  // conversation_summaries 表：对话摘要缓存
  db.exec(`
    CREATE TABLE IF NOT EXISTS conversation_summaries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      case_id INTEGER NOT NULL,
      message_count INTEGER NOT NULL,
      summary TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (case_id) REFERENCES cases(id),
      UNIQUE(case_id, message_count)
    );
  `);

  // 创建索引
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_chat_history_case_id ON chat_history(case_id);
    CREATE INDEX IF NOT EXISTS idx_documents_case_id ON documents(case_id);
    CREATE INDEX IF NOT EXISTS idx_case_updates_case_id ON case_updates(case_id);
    CREATE INDEX IF NOT EXISTS idx_user_profile_category ON user_profile(category);
    CREATE INDEX IF NOT EXISTS idx_conversation_summaries_case_id ON conversation_summaries(case_id);
  `);
}

initDatabase();

export default db;

