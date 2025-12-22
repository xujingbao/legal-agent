# 生产阶段：使用本地构建的前端和后端，在容器内安装依赖并编译 better-sqlite3
FROM node:20-alpine AS production

# 安装构建工具（better-sqlite3 需要编译原生模块）
RUN apk add --no-cache python3 make g++

# 安装 pnpm（使用 npm 淘宝镜像，避免网络问题）
RUN npm config set registry https://registry.npmmirror.com && \
    npm install -g pnpm && \
    npm config set registry https://registry.npmjs.org

# 设置工作目录
WORKDIR /app

# 复制后端源代码和依赖文件
COPY backend/package.json backend/pnpm-lock.yaml ./backend/

# 复制后端源代码
COPY backend/src ./backend/src

# 复制本地构建的前端产物到后端的 public 目录
# 注意：需要先在本地执行前端构建（cd frontend && pnpm run build）
COPY frontend/dist ./backend/public

# 复制版本号文件
COPY VERSION ./VERSION

# 在容器内安装后端依赖（会自动编译 better-sqlite3 为 Linux 架构）
# 使用淘宝镜像源加速下载
WORKDIR /app/backend
RUN pnpm config set registry https://registry.npmmirror.com && \
    pnpm install --prod --frozen-lockfile && \
    pnpm config set registry https://registry.npmjs.org

# 创建数据目录并设置权限
RUN mkdir -p /app/backend/data && chmod 777 /app/backend/data

# 暴露端口
EXPOSE 3000

# 设置环境变量
ENV NODE_ENV=production
ENV PORT=3000

# 启动应用
CMD ["node", "src/app.js"]
