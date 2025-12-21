import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { existsSync, readFileSync } from 'fs';
import chatRoutes from './routes/chat.js';
import casesRoutes from './routes/cases.js';
import documentsRoutes from './routes/documents.js';
import profileRoutes from './routes/profile.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const INITIAL_PORT = Number(process.env.PORT) || 3000;

// 中间件
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 路由
app.use('/api/chat', chatRoutes);
app.use('/api/cases', casesRoutes);
app.use('/api/documents', documentsRoutes);
app.use('/api/profile', profileRoutes);

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 版本信息
app.get('/api/version', (req, res) => {
  try {
    const versionPath = path.join(__dirname, '../../VERSION');
    if (existsSync(versionPath)) {
      const version = readFileSync(versionPath, 'utf8').trim();
      res.json({ version, timestamp: new Date().toISOString() });
    } else {
      res.json({ version: 'unknown', timestamp: new Date().toISOString() });
    }
  } catch (err) {
    res.json({ version: 'unknown', timestamp: new Date().toISOString() });
  }
});

// 静态文件服务（生产环境）
// 从 src/app.js 向上到 backend，然后进入 public 目录
const staticDir = path.join(__dirname, '../public');
if (existsSync(staticDir)) {
  app.use(express.static(staticDir));
  // SPA 路由回退
  app.get('*', (req, res) => {
    res.sendFile(path.join(staticDir, 'index.html'));
  });
}

// 错误处理
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error'
  });
});

function startServer(port, attempt = 0) {
  const server = app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
  });

  server.on('error', (err) => {
    if (err?.code === 'EADDRINUSE' && attempt < 10) {
      const nextPort = port + 1;
      console.warn(`端口 ${port} 已被占用，尝试使用 ${nextPort}`);
      setTimeout(() => startServer(nextPort, attempt + 1), 200);
      return;
    }

    console.error('Server failed to start:', err);
    process.exit(1);
  });
}

startServer(INITIAL_PORT);
