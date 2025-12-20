#!/bin/bash

# Docker 构建脚本
# 用法: ./build.sh [镜像名称] [标签]
# 注意: 此脚本需要在项目根目录执行
# 注意: 构建前需要先在本地构建前端（cd frontend && pnpm run build）

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

IMAGE_NAME=${1:-legal-agent}
TAG=${2:-latest}

echo "构建 Docker 镜像: ${IMAGE_NAME}:${TAG}"
echo "构建上下文: ${PROJECT_ROOT}"

# 检查前端构建产物是否存在
if [ ! -d "$PROJECT_ROOT/frontend/dist" ]; then
    echo "⚠️  前端构建产物不存在，正在构建前端..."
    cd "$PROJECT_ROOT/frontend"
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

cd "$PROJECT_ROOT"
docker build -f docker/Dockerfile -t ${IMAGE_NAME}:${TAG} .

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ 构建成功！"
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

