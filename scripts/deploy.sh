#!/usr/bin/env bash
# 将 build/ 构建产物部署到远程服务器的指定目录（使用 ssh / scp）。
#
# 用法：
#   ./scripts/deploy.sh <远程主机> <远程目录>
# 例如：
#   ./scripts/deploy.sh 192.168.1.20 /home/pi/dashboard
#   ./scripts/deploy.sh pi@192.168.1.20 /var/www/dashboard
#
# 说明：
# - <远程主机> 可以是 IP、主机名或 用户名@主机；未指定用户名时使用
#   DEPLOY_USER（默认当前登录用户）。
# - 远程目录不存在时会自动创建；部署会先【清空】该目录下的所有旧文件
#   再上传新文件（目录本身保留），期间站点会短暂缺文件，请勿把数据目录
#   指到这里。
# - 需要能通过 ssh 连上远程主机（建议先 ssh-copy-id 配置免密登录）。
# - 构建产物不存在时请先执行：./scripts/with-node14.sh yarn build
#
# 可选环境变量：
#   DEPLOY_USER     连接用户名（默认当前用户）
#   DEPLOY_PORT     SSH 端口（默认 22）
#   DEPLOY_SSH_KEY  私钥文件路径（如 ~/.ssh/id_ed25519）
#   BUILD_DIR       本地构建目录（默认 build）
set -euo pipefail

if [ "$#" -ne 2 ]; then
  echo "用法：$0 <远程主机> <远程目录>" >&2
  echo "例如：$0 192.168.1.20 /home/pi/dashboard" >&2
  exit 2
fi

HOST_ARG="$1"
REMOTE_DIR="$2"
BUILD_DIR="${BUILD_DIR:-build}"
PORT="${DEPLOY_PORT:-22}"

if [[ "$HOST_ARG" == *@* ]]; then
  TARGET="$HOST_ARG"
else
  TARGET="${DEPLOY_USER:-$(id -un)}@$HOST_ARG"
fi

if [ ! -d "$BUILD_DIR" ]; then
  echo "错误：本地构建目录 $BUILD_DIR 不存在，请先执行：" >&2
  echo "      ./scripts/with-node14.sh yarn build" >&2
  exit 1
fi

# 拒绝明显的危险目标，防止下一步清空操作误删系统/用户目录。
case "$REMOTE_DIR" in
  ""|"/")
    echo "错误：目标目录无效或过于危险（'$REMOTE_DIR'），拒绝部署。" >&2
    exit 1
    ;;
esac

# 把路径转义成可安全嵌入远程 shell 命令的单引号形式。
shellquote() {
  printf "'%s'" "${1//\'/\'\\\'\'}"
}
REMOTE_DIR_Q="$(shellquote "$REMOTE_DIR")"

SSH_ARGS=(-p "$PORT" -o ConnectTimeout=10)
SCP_ARGS=(-P "$PORT" -o ConnectTimeout=10)
if [ -n "${DEPLOY_SSH_KEY:-}" ]; then
  SSH_ARGS+=(-i "$DEPLOY_SSH_KEY")
  SCP_ARGS+=(-i "$DEPLOY_SSH_KEY")
fi

echo "==> 连接 $TARGET（端口 $PORT），检查目标目录安全性 ..."
# 在远程用其自身的 $HOME 做比对，避免误清空远程用户主目录。
UNSAFE="$(ssh "${SSH_ARGS[@]}" "$TARGET" \
  "case $REMOTE_DIR_Q in /|\"\$HOME\") echo UNSAFE;; esac")"
if [ -n "$UNSAFE" ]; then
  echo "错误：目标目录过于危险（$REMOTE_DIR），拒绝部署。" >&2
  exit 1
fi

echo "==> 创建远程目录 $REMOTE_DIR（如不存在）..."
ssh "${SSH_ARGS[@]}" "$TARGET" "mkdir -p -- $REMOTE_DIR_Q"

echo "==> 清空远程目录旧文件 ..."
ssh "${SSH_ARGS[@]}" "$TARGET" \
  "find $REMOTE_DIR_Q -mindepth 1 -maxdepth 1 -exec rm -rf -- {} +"

echo "==> 上传 $BUILD_DIR/ 到 $TARGET:$REMOTE_DIR ..."
# 收集全部文件（含点开头的隐藏文件）；nullglob 避免无可匹配项时报错。
shopt -s nullglob
PATHS=("$BUILD_DIR"/* "$BUILD_DIR"/.[!.]* "$BUILD_DIR"/..?*)
shopt -u nullglob
if [ "${#PATHS[@]}" -eq 0 ]; then
  echo "错误：$BUILD_DIR 目录为空，没有可上传的文件。" >&2
  exit 1
fi
scp "${SCP_ARGS[@]}" -r "${PATHS[@]}" "$TARGET:$REMOTE_DIR/"

echo "==> 部署完成：$BUILD_DIR/ -> $TARGET:$REMOTE_DIR"
