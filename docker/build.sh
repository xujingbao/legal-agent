#!/bin/bash

# Docker 构建脚本
# 用法: ./build.sh [镜像名称] [标签] [平台]
#   示例: ./build.sh legal-agent latest linux/amd64
#   平台可选值: linux/amd64, linux/arm64, linux/arm/v7 等
#   默认平台: linux/amd64（兼容 x86_64 服务器）
# 注意: 此脚本需要在项目根目录执行
# 注意: 构建前需要先在本地构建前端（cd frontend && pnpm run build）

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

IMAGE_NAME=${1:-legal-agent}
TAG=${2:-latest}
PLATFORM=${3:-linux/amd64}  # 默认构建 amd64 平台，兼容 x86_64 服务器

# 读取版本号
VERSION_FILE="$PROJECT_ROOT/VERSION"
if [ -f "$VERSION_FILE" ]; then
    VERSION=$(cat "$VERSION_FILE" | tr -d '[:space:]')
    echo "构建 Docker 镜像: ${IMAGE_NAME}:${TAG}"
    echo "版本号: ${VERSION}"
    echo "目标平台: ${PLATFORM}"
    echo "构建上下文: ${PROJECT_ROOT}"
else
    echo "⚠️  警告: VERSION 文件不存在，使用默认版本号"
    VERSION="unknown"
    echo "构建 Docker 镜像: ${IMAGE_NAME}:${TAG}"
    echo "版本号: ${VERSION}"
    echo "目标平台: ${PLATFORM}"
    echo "构建上下文: ${PROJECT_ROOT}"
fi

# 检查前端构建产物是否存在
if [ ! -d "$PROJECT_ROOT/frontend/dist" ]; then
    echo "⚠️  前端构建产物不存在，正在构建前端..."
    cd "$PROJECT_ROOT/frontend"
    pnpm install --frozen-lockfile
    pnpm run build
    if [ $? -ne 0 ]; then
        echo "❌ 前端构建失败，请先手动构建前端："
        echo "   cd frontend && pnpm run build"
        exit 1
    fi
    cd "$PROJECT_ROOT"
    echo "✅ 前端构建完成"
else
    echo "✅ 前端构建产物已存在"
fi

# 检查后端 node_modules 是否存在，如果不存在则先安装后端依赖
if [ ! -d "$PROJECT_ROOT/backend/node_modules" ]; then
    echo "⚠️  后端依赖不存在，正在安装后端依赖..."
    cd "$PROJECT_ROOT/backend"
    pnpm install --prod --frozen-lockfile
    if [ $? -ne 0 ]; then
        echo "❌ 后端依赖安装失败，请先手动安装："
        echo "   cd backend && pnpm install --prod"
        exit 1
    fi
    cd "$PROJECT_ROOT"
    echo "✅ 后端依赖安装完成"
else
    echo "✅ 后端依赖已存在"
fi

cd "$PROJECT_ROOT"
# 构建镜像，同时打上版本号标签
docker build --platform ${PLATFORM} -f docker/Dockerfile \
    -t ${IMAGE_NAME}:${TAG} \
    -t ${IMAGE_NAME}:${VERSION} \
    .

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ 构建成功！"
    echo "   镜像: ${IMAGE_NAME}:${TAG}"
    echo "   版本: ${IMAGE_NAME}:${VERSION}"
    echo ""
    echo "运行镜像:"
    echo "  docker run -p 3000:3000 ${IMAGE_NAME}:${TAG}"
    echo ""
    echo "运行镜像（挂载数据卷）:"
    echo "  docker run -p 3000:3000 -v \$(pwd)/backend/data:/app/backend/data ${IMAGE_NAME}:${TAG}"
    echo ""
    echo "运行镜像（使用环境变量文件）:"
    echo "  docker run -p 3000:3000 --env-file docker/env.example -v \$(pwd)/backend/data:/app/backend/data ${IMAGE_NAME}:${TAG}"
fi

