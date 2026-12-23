# 夜航 · Night Voyage

基于 TypeScript、Node.js 和 SQLite 的互动小说与角色聊天应用。支持本地模拟、DeepSeek 和 OpenAI。

## 快速开始

安装 Node.js 24.12+，无需安装第三方依赖。Windows 可直接双击 `start.cmd`。

```sh
git clone https://github.com/christicha/NIGHT-VOYAGE.git
cd NIGHT-VOYAGE
npm start
```

打开 [本地夜航](http://127.0.0.1:3786)，注册后选择剧本或角色。默认使用模拟模式。要使用真实模型，打开「API 设置」，选择服务商和模型，填写密钥并保存。测试连接、生成选项和总结可能单独计费。

## 作品与存档

| 内容 | 谁可以使用 | 谁可以修改或删除 |
| --- | --- | --- |
| 私密剧本或角色（默认） | 作者 | 作者 |
| 公开剧本或角色 | 所有登录用户，可独立开局或单聊 | 作者 |
| 进度、聊天、记忆、API 设置 | 当前账号 | 当前账号 |

- 「全部 / 我的 / 公开」可切换作品范围。旧作品默认私密。
- 公开角色会分享人设和内心记忆。公开剧本会分享设定及专属人物，引用的角色须先公开。
- 存档保留开局快照。修改、删除或转为私密不会改写他人已有存档。删除引用中的角色前，先从剧本移除。

## 回合与 AI

- 每轮支持自由输入或编辑四条建议，仅最新一轮可撤回或重新生成。
- 单聊通过 SSE 逐段接收文字。剧本按完整段落识别旁白与演员，再逐字显示，结算工具参数不会显示在正文中。
- 服务端校验演员、属性键、数值范围、事件和物品。完整回复通过后，存档与请求编号在同一事务提交。重复提交同一请求返回当前存档，旧版本请求会被拒绝。
- 「上下文」可查看发给模型的资料，包括剧本、玩家、人脉、数值、背包、事件、记忆和近期对话。「故事记忆」可调整总结间隔和上下文预算。

## Docker 单机部署

安装支持 `--wait` 的 Docker Compose v2。仅供本机访问时，直接运行下方启动命令。启用 HTTPS 时，先解析域名，开放 TCP 80、443，复制 `.env.example` 为 `.env` 并替换域名。

```dotenv
PUBLIC_ORIGIN=https://night.example.com
COMPOSE_PROFILES=https
```

```sh
docker compose up -d --build --wait
docker compose logs --tail=50
```

服务默认绑定本机 3786 端口。HTTPS 模式由 Caddy 代理。当前开放注册，建议仅供可信用户试用，公开运营前需增加注册控制及限流。

### 数据与更新

| 内容 | 本机默认路径 | Compose 容器路径 |
| --- | --- | --- |
| 用户、存档、明文对话及加密 API Key | `stories.db` | `/data/stories.db` |
| 首次保存密钥时生成的主密钥 | `stories.db.key` | `/keys/master.key` |

本机和 Docker 默认使用不同数据库。可用 `DATA_FILE` 和 `NIGHT_KEY_FILE` 指定路径。更新前停服，分别备份数据库与主密钥。丢失主密钥需重新配置 API Key。不要公开备份或执行 `docker compose down -v`。

```sh
git pull --ff-only
docker compose up -d --build --wait
```

## 开发与测试

- `frontend/` 页面、编辑器、流式显示
- `backend/` HTTP 接口、权限目录、模型连接和密钥管理
- `game/` 剧本、结算、关系、资产和记忆
- `tests/` 使用隔离数据库和模拟模型，运行 `npm test` 无需真实密钥

GitHub Actions 在推送和拉取请求时执行测试、构建容器并检查首页与 `/healthz`。服务器更新需单独执行。
