# 生产阶段：直接使用本地构建的前端产物
FROM node:20-alpine AS production

# 安装构建工具（better-sqlite3 需要编译原生模块）
RUN apk add --no-cache python3 make g++

# 安装 pnpm
RUN npm install -g pnpm

# 设置工作目录
WORKDIR /app

# 复制根目录 package.json 和 pnpm-workspace.yaml（用于 workspaces）
COPY package.json pnpm-workspace.yaml* ./

# 复制后端 package.json 和 lock 文件
COPY backend/package.json backend/pnpm-lock.yaml* ./backend/

# 安装后端生产依赖（使用 workspaces）
# 注意：根目录没有 pnpm-lock.yaml，使用子项目的 lock 文件
# better-sqlite3 需要编译原生模块，允许构建脚本执行
RUN pnpm install --prod --config.ignore-scripts=false

# 复制后端源代码
COPY backend ./backend

# 复制本地构建的前端产物到后端的 public 目录
# 注意：需要先在本地执行前端构建（cd frontend && pnpm run build）
COPY frontend/dist ./backend/public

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

