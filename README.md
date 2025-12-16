# 法律助手

一个基于对话助手的智能法律案件管理系统。

## 功能特性

- 🤖 智能对话助手：通过自然语言交互管理案件
- 📋 案件管理：创建、完善、跟进各类法律案件
- 📄 诉讼材料生成：自动生成起诉书、答辩状等法律文书
- 📝 完整记录：对话历史、操作记录、材料版本管理
- 📱 H5友好：移动端适配，响应式设计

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

