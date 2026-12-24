FROM cngongbao-registry.cn-hangzhou.cr.aliyuncs.com/base/node:20.14.0-alpine3.20 AS build-stage

WORKDIR /app

# 复制配置文件（包括 .npmrc）
COPY .npmrc package.json pnpm-lock.yaml ./

RUN npm install -g pnpm@10.24.0

# 安装依赖（从私有 registry 安装 @sparkzxl/* 包）；
# frozen-lockfile 要求 lockfile 与 registry 的 integrity 完全一致，保证可复现构建，
# 前提是已发布版本不可覆盖（发版脚本已移除 force 覆盖模式）。
RUN pnpm install --frozen-lockfile

# 验证必需的包是否可用
RUN echo "Verifying @sparkzxl packages..." && \
    pnpm list @sparkzxl/ui-components @sparkzxl/shared-types || \
    (echo "ERROR: Required @sparkzxl packages are not available in the registry" && exit 1)

# 复制源代码（.dockerignore 会排除 packages 目录）
COPY . /app

# 组件注册与迁移口径门禁（与本仓之外的阻断口径一致）
RUN pnpm lint:check

# 构建主项目（使用仓库依赖时不需要构建子包）
RUN pnpm run build

FROM cngongbao-registry.cn-hangzhou.cr.aliyuncs.com/base/nginx:stable AS production-stage
COPY --from=build-stage /app/dist /usr/share/nginx/html
COPY default.conf.template /etc/nginx/templates/

# 设置环境变量，这将在构建时被替换到 nginx.conf 文件中
ENV PROXY_PASS_URL=your_pass_url
# 暴露端口
EXPOSE 80

# 启动Nginx
CMD ["nginx", "-g", "daemon off;"]
