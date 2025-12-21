# 生产阶段：使用本地构建的前端和后端，但在容器内重新编译 better-sqlite3
FROM node:20-alpine AS production

# 安装构建工具（better-sqlite3 需要编译原生模块）
RUN apk add --no-cache python3 make g++

# 设置工作目录
WORKDIR /app

# 复制本地构建的后端（包括 node_modules，但 better-sqlite3 需要在容器内重新编译）
# 注意：需要先在本地执行后端依赖安装（cd backend && pnpm install --prod）
COPY backend ./backend

# 复制本地构建的前端产物到后端的 public 目录
# 注意：需要先在本地执行前端构建（cd frontend && pnpm run build）
COPY frontend/dist ./backend/public

# 复制版本号文件
COPY VERSION ./VERSION

# 在容器内重新编译 better-sqlite3（适配 Linux 架构）
# 因为本地编译的是 macOS 架构，容器是 Linux 架构
RUN cd backend/node_modules/.pnpm/better-sqlite3@*/node_modules/better-sqlite3 && \
    npm run build-release

# 创建数据目录并设置权限
RUN mkdir -p /app/backend/data && chmod 777 /app/backend/data

# 设置工作目录为后端目录
WORKDIR /app/backend

# 暴露端口
EXPOSE 3000

# 设置环境变量
ENV NODE_ENV=production
ENV PORT=3000

# 启动应用
CMD ["node", "src/app.js"]
