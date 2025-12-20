# Docker 部署说明

本目录包含 Docker 相关的配置文件和脚本。

## 文件说明

- `Dockerfile` - Docker 镜像构建文件
- `build.sh` - 构建脚本
- `env.example` - 环境变量示例文件
- `docker-compose.yml` - Docker Compose 配置文件
- `README.md` - 本说明文件

## 快速开始

### 1. 准备环境变量

复制环境变量示例文件并配置：

```bash
cp docker/env.example docker/.env
# 编辑 docker/.env 文件，填入你的配置
```

### 2. 构建前端和后端（必需）

在构建 Docker 镜像前，需要先在本地构建前端和安装后端依赖：

```bash
# 构建前端
cd frontend
pnpm install --frozen-lockfile
pnpm run build
cd ..

# 安装后端依赖（better-sqlite3 会在本地编译）
cd backend
pnpm install --prod --frozen-lockfile
cd ..
```

或者使用构建脚本（会自动检查并构建前端和后端）：

```bash
./docker/build.sh
```

### 3. 构建镜像

使用构建脚本（在项目根目录执行，会自动构建前端和后端）：

```bash
# 默认构建 linux/amd64 平台（适用于 x86_64 服务器）
./docker/build.sh

# 指定平台构建
./docker/build.sh legal-agent latest linux/amd64   # x86_64 服务器
./docker/build.sh legal-agent latest linux/arm64   # ARM64 服务器（如 Apple Silicon）
```

**注意**：
- 构建脚本会自动检查并构建前端和后端依赖，如果不存在会自动执行构建/安装
- 如果要在 x86_64 服务器上运行，必须使用 `linux/amd64` 平台构建
- 在 macOS（Apple Silicon）上构建时，默认会构建 ARM64 镜像，需要指定 `linux/amd64` 才能在 x86_64 服务器上运行

或者手动构建：

```bash
# 1. 先构建前端和后端
cd frontend && pnpm run build && cd ..
cd backend && pnpm install --prod && cd ..

# 2. 构建 Docker 镜像（指定平台）
docker build --platform linux/amd64 -f docker/Dockerfile -t legal-agent:latest .
```

**在服务器上构建**（推荐）：

如果服务器是 x86_64 架构，建议直接在服务器上构建：

```bash
# 在服务器上克隆项目后
cd legal-agent
./docker/build.sh legal-agent latest linux/amd64
```

### 3. 运行容器

#### 方式一：使用 docker run

```bash
# 基本运行
docker run -p 3000:3000 legal-agent:latest

# 使用环境变量文件
docker run -p 3000:3000 --env-file docker/.env legal-agent:latest

# 挂载数据卷（持久化数据库）
docker run -p 3000:3000 \
  --env-file docker/.env \
  -v $(pwd)/backend/data:/app/backend/data \
  legal-agent:latest
```

#### 方式二：使用 docker-compose（推荐）

在 `docker` 目录下执行：

```bash
cd docker
docker compose up -d
```

**注意**：docker-compose.yml 配置为使用已构建的镜像 `legal-agent:latest`。
如果镜像不存在，需要先构建：

```bash
# 在项目根目录执行
./docker/build.sh

# 然后启动
cd docker
docker compose up -d
```

查看日志：

```bash
docker-compose logs -f
```

停止服务：

```bash
docker-compose down
```

## 环境变量说明

| 变量名 | 说明 | 默认值 | 必需 |
|--------|------|--------|------|
| `OPENAI_API_KEY` | OpenAI API 密钥 | - | 是 |
| `OPENAI_API_BASE` | OpenAI API 基础 URL | `https://api.openai.com/v1` | 否 |
| `PORT` | 服务端口 | `3000` | 否 |
| `NODE_ENV` | 运行环境 | `production` | 否 |
| `CORS_ORIGIN` | CORS 允许的源 | `http://localhost:3000` | 否 |
| `DB_PATH` | 数据库文件路径 | `./data/legal-agent.db` | 否 |

## 数据持久化

数据库文件默认存储在 `backend/data/legal-agent.db`。使用 Docker 时，建议通过数据卷挂载来持久化数据：

```bash
-v $(pwd)/backend/data:/app/backend/data
```

## 健康检查

容器包含健康检查端点：`http://localhost:3000/health`

## 故障排查

1. **查看容器日志**：
   ```bash
   docker logs legal-agent
   ```

2. **进入容器调试**：
   ```bash
   docker exec -it legal-agent sh
   ```

3. **检查端口占用**：
   ```bash
   lsof -i :3000
   ```

