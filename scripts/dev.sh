#!/bin/bash

# 开发模式启动脚本 - 同时运行组件库 watch 和主项目 dev

echo "🚀 Starting development environment..."
echo ""
echo "This will start:"
echo "  1. Component library watch mode (Terminal 1)"
echo "  2. Main project dev server (Terminal 2)"
echo ""
echo "Press Ctrl+C to stop both processes"
echo ""

# 使用 trap 确保退出时清理所有子进程
trap "echo ''; echo 'Stopping all processes...'; kill 0; exit" INT TERM

# 启动组件库 watch
echo "📦 Starting component library watch..."
pnpm --filter @sparkzxl/ui-components build:watch &
COMPONENT_PID=$!

# 等待组件库首次构建完成
sleep 3

# 启动主项目 dev
echo "🌐 Starting main project dev server..."
pnpm dev &
MAIN_PID=$!

# 等待任一进程结束
wait $COMPONENT_PID $MAIN_PID
