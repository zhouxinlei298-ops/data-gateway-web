# 本地联调环境（data-gateway-web）

> 定位：本项目本地启动与联调的权威速查。跨项目全局记录见 `~/IdeaProjects/LOCAL_DEV_ENVIRONMENT.md`（不入库）；本文件随仓库演进，命令以本文件为准。
>
> 最后核对：2026-12-21（前端本地端口由 `3000` 调整为 `5174`，`3000` 留给 SUW；静态核对 `.env.development`、`package.json` scripts、`vite.config.dev.mts`）

## 拓扑与端口

| 组件 | 入口 | 说明 |
| --- | --- | --- |
| DGW 前端（本项目） | `http://localhost:5174/` | link 模式 Vite（`pnpm dev`，端口取 `devPort`），代理 `/api` → `VITE_APP_BASE_URL` |
| 配套后端 data-gateway | `http://127.0.0.1:8090/` | JDK 21 · Spring Boot 3.x，health `/actuator/health` |
| 本地 Nacos | `127.0.0.1:8848` | namespace `998b79c4-8597-47ac-851b-b459f2428ad6`（后端消费） |

- 联调入口 `pnpm dev`（端口 `5174`，`src/config/setting.config.ts` 的 `devPort`）；`.env.development` 已指向组件库源码，`pnpm dev` 同样走源码联调。`dev:link` / `dev:restart` 已同步去掉 `--port 3000` 硬编码。
- `3000` 归 SUW 前端、`3001` 归 AUW 前端；DGW 固定 `5174`，三者互不占用。

## 前端启动

```bash
cd data-gateway-project/data-gateway-web
pnpm dev:link
```

- `dev:link` = `VITE_LINK_COMPONENTS=../../apollo-user-project/spark/sparkzxl-component-library pnpm dev:restart`，link 模式消费组件库源码；`.env.development` 已写同一绝对路径，普通 `pnpm dev` 当前同样走源码联调。
- 组件库三包版本一致性约定与发版口径见 AGENTS.md「@sparkzxl 三包依赖约定」。
- 修改组件库源码后必须重启 dev server 并硬刷新；重启前先确认用户是否正在验收，不要自动停止服务。

## 配套后端启动（data-gateway）

```bash
cd data-gateway-project/data-gateway/data-gateway-server
export JAVA_HOME="$(/usr/libexec/java_home -v 21)"
export NACOS_URL=127.0.0.1:8848
export NACOS_NAMESPACE=998b79c4-8597-47ac-851b-b459f2428ad6
export NACOS_USERNAME=nacos
export NACOS_PASSWORD=nacos
export LOADBALANCE_ZONE=dev
mvn -o spring-boot:run
```

- `NACOS_URL` / `NACOS_NAMESPACE` 必须注入；本地 namespace 需存在 `redis-3.x.yaml`、`rabbitmq-data-gateway.yaml`、`aliyun-sls-log.yaml`、`data-gateway-server-3.x.yaml`。
- 后端侧完整约定（凭据注入、沙箱 `user.home` 重定向、健康检查）见 data-gateway 仓库 `LOCAL_DEV_ENVIRONMENT.md`。

## 健康检查与端口

```bash
curl -sS http://127.0.0.1:8090/actuator/health   # {"status":"UP"}
lsof -nP -iTCP:5174 -sTCP:LISTEN
lsof -nP -iTCP:8090 -sTCP:LISTEN
```

## 联调约定

- 功能开发与联调一律以本地环境契约启动：DGW 前端 `5174`（link 模式）↔ data-gateway-server `8090`；代理目标取自 `.env.development` 的 `VITE_APP_BASE_URL`（当前 `http://127.0.0.1:8090`）。
- 服务启动后保持运行、交由用户验收；只有确认归属自己的进程才能停止或重启。
- 浏览器验收保持只读：不点击保存、删除、撤销、提交等写库操作；凭据只在登录页输入，MFA 触发时停止并由用户处理。
