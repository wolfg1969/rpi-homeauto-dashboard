#!/usr/bin/env bash
# 使用 Node 14 工具链执行命令，兼容需要旧版 Node 的 react-scripts 1.0.13。
#
# 用法：
#   ./scripts/with-node14.sh yarn install
#   ./scripts/with-node14.sh yarn start
#   ./scripts/with-node14.sh yarn build
#
# 默认工具链路径可用环境变量覆盖：
#   NODE14_HOME=... YARN1_HOME=... ./scripts/with-node14.sh yarn start
set -euo pipefail

if [ "$#" -eq 0 ]; then
  echo "用法：$0 <命令> [参数...]" >&2
  echo "例如：$0 yarn start" >&2
  exit 2
fi

NODE14_HOME="${NODE14_HOME:-$HOME/.local/share/nodejs/node-v14.21.3-linux-x64}"
YARN1_HOME="${YARN1_HOME:-$HOME/.local/share/yarn-v1.22.22}"

if [ -x "$NODE14_HOME/bin/node" ]; then
  export PATH="$NODE14_HOME/bin:$PATH"
elif [ "$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || true)" != "14" ]; then
  echo "错误：未找到 Node 14，而当前 Node 也不是 v14。" >&2
  echo "      请安装 Node 14.21.3，或用 NODE14_HOME 指向其安装目录。" >&2
  exit 1
fi

if [ -x "$YARN1_HOME/bin/yarn" ]; then
  export PATH="$YARN1_HOME/bin:$PATH"
elif ! command -v yarn >/dev/null 2>&1; then
  echo "错误：未找到 yarn 1.x。请安装 Yarn 1（corepack 自带的 yarn 需要 Node 18+），" >&2
  echo "      或用 YARN1_HOME 指向其安装目录。" >&2
  exit 1
fi

exec "$@"
