#!/bin/bash
#
# 切换 @sparkzxl/* 三件套（design-tokens / shared-types / ui-components）到指定精确版本，
# 并刷新 pnpm-lock.yaml。
#
# 用法:
#   bash scripts/switch-sparkzxl.sh <version>            # 三件套统一切到该版本并 pnpm install
#   bash scripts/switch-sparkzxl.sh <version> --check    # 只校验 registry 上是否存在，不改任何文件
#
# 快照版本形如 2.0.5-snapshot.20261026120133，由组件库的 scripts/publish-snapshot.sh 生成；
# 切回正式版直接传正式版本号（如 2.0.5）。
#
# 约束：package.json 中三个包一律精确版本，禁止 ^/~ 等范围——Docker 构建的
# --frozen-lockfile 依赖 lockfile 与 registry 的 integrity 完全一致，范围版本会破坏该前提。
# 切换后 package.json + pnpm-lock.yaml 的变更随业务代码一起提交。

set -euo pipefail

cd "$(dirname "$0")/.."

RED='\033[0;31m'
GREEN='\033[0;32m'
CYAN='\033[0;36m'
NC='\033[0m'

VERSION="${1:-}"
CHECK_ONLY=false
[ "${2:-}" = "--check" ] && CHECK_ONLY=true

if [ -z "$VERSION" ]; then
  grep '^#' "$0" | cut -c3-
  exit 1
fi

if ! [[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$ ]]; then
  echo -e "${RED}非法版本：${VERSION}。只接受精确版本（x.y.z 或 x.y.z-预发布号），不接受范围。${NC}"
  exit 1
fi

REGISTRY=$(sed -n 's/^@sparkzxl:registry=//p' .npmrc | head -1)
PACKAGES=(design-tokens shared-types ui-components)

registry_has_version() {
  node -e "
    fetch(process.argv[1] + encodeURIComponent(process.argv[2]).replace('%40', '@'))
      .then(async (res) => {
        if (res.status === 404) { console.log('no'); return; }
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const manifest = await res.json();
        console.log(manifest.versions && manifest.versions[process.argv[3]] ? 'yes' : 'no');
      })
      .catch((err) => { console.error(err.message); process.exit(2); });
  " "$REGISTRY" "@sparkzxl/$1" "$VERSION"
}

echo -e "${CYAN}校验 ${REGISTRY} 上的 @sparkzxl/*@${VERSION} ...${NC}"
MISSING=0
for pkg in "${PACKAGES[@]}"; do
  if [ "$(registry_has_version "$pkg")" = "yes" ]; then
    echo "  @sparkzxl/$pkg@$VERSION 存在"
  else
    echo -e "${RED}  @sparkzxl/$pkg@$VERSION 不存在${NC}"
    MISSING=1
  fi
done

if [ "$MISSING" = 1 ]; then
  echo -e "${RED}存在缺失的包，中止。请确认组件库已发布该版本。${NC}"
  exit 1
fi

if [ "$CHECK_ONLY" = true ]; then
  echo -e "${GREEN}校验通过。${NC}"
  exit 0
fi

node -e "
  const fs = require('fs');
  const file = 'package.json';
  const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
  const version = process.argv[1];
  const names = process.argv.slice(2).map((pkg) => \`@sparkzxl/\${pkg}\`);
  for (const name of names) {
    if (!(name in manifest.dependencies)) {
      console.error(\`\${name} 不在 dependencies 中，中止\`);
      process.exit(1);
    }
    manifest.dependencies[name] = version;
  }
  fs.writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n');
  console.log(\`package.json 已更新：\${names.join(', ')} -> \${version}\`);
" "$VERSION" "${PACKAGES[@]}"

pnpm install
echo -e "${GREEN}已切换到 @sparkzxl/*@${VERSION}，package.json 与 pnpm-lock.yaml 随业务代码一起提交。${NC}"
