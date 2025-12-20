# 法律助手

**您的智能法律顾问**

法律助手是一款专业的智能法律顾问应用，致力于为个人用户提供便捷、高效的法律服务支持。无论您遇到的是复杂的法律纠纷，还是日常生活中的琐碎法律事务，法律助手都能为您提供专业的指导和帮助。

## 核心功能

### 💬 法律咨询
通过对话与AI法律助手交流，获得专业的法律建议和问题解答，处理日常法律琐碎事务，快速理解法律问题并制定应对策略。

### 📋 案件管理
创建和管理法律案件，记录案件背景、当事人信息等关键信息，便于随时查阅和跟进。

### 📄 文书生成
自动生成各类法律文书，支持分类管理（诉讼材料、分析报告、证据材料、其他附件），适用于法院或检察院。

### 🔍 文件审查
智能审查各类法律文件，包括合同、协议、法律文书等，识别潜在风险点，提供专业修改建议，保障您的合法权益。

## 适用场景

- 租房合同纠纷
- 劳动争议处理
- 消费维权
- 合同审查与起草
- 债务追讨
- 交通事故处理
- 邻里纠纷调解
- 其他日常法律事务

## 技术栈

### 前端
- Vue 3 (Composition API)
- markstream-vue (流式渲染)
- Vite
- Vue Router

### 后端
- Node.js + Express
- SQLite
- OpenAI兼容API
- Server-Sent Events (SSE)

## 快速开始

### 安装依赖

```bash
npm install
cd frontend && npm install
cd ../backend && npm install
```

### 配置环境变量

复制 `backend/.env.example` 到 `backend/.env` 并配置：

```env
OPENAI_API_BASE=https://api.openai.com/v1
OPENAI_API_KEY=your-api-key
DB_PATH=./data/legal-agent.db
PORT=3000
```

### 启动开发服务器

```bash
npm run dev
```

前端运行在 http://localhost:5173
后端运行在 http://localhost:3000

## 项目结构

```
legal-agent/
├── frontend/     # Vue前端应用
├── backend/      # Node.js后端服务
└── README.md
```

## License

MIT

