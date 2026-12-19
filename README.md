# 战车割草大作战（NEON GARAGE）

一款中文 3D 浏览器战车狩猎游戏。驾驶霓虹战车在未来科技车库出发，冲进赛博街区、沙漠废土、
冰雪基地与熔岩核心，用车载武器清扫一波又一波怪物，赚取金币解锁更强的战车，或与好友开房
联机共同猎杀。

技术栈：Three.js 0.186 + TypeScript + Vite 前端，Node 22 WebSocket 权威服务器（`server/`）。

## 玩法一览

| 系统 | 说明 |
| --- | --- |
| 战斗 | 8 种战车，各有独特武器（双联机炮、电弧、等离子、榴弹、轨道炮、虚空脉冲等）与主动技能；速度、攻击力、护甲三项升级 |
| 怪物 | 爬虫、喷吐者、重装兽、无人机四种普通怪，最终波出现 Boss；击杀掉金币，连杀有倍率加成 |
| 关卡 | 霓虹都市、沙漠废土、冰雪基地、熔岩核心，波次与难度递增，通关有金币奖励 |
| 经济 | 金币用于解锁战车与升级；任务、每日签到式奖励、金币礼包、广告激励、订阅返利形成闭环 |
| 车库 | 3D 展厅可旋转查看战车，改装车漆、底盘灯、轮毂、车顶、尾翼与贴花 |
| 联机 | 创建房间生成 6 位房间号，好友输入号码加入；2–4 人共享怪物，显示全队生命值与击杀排行榜 |
| 存档 | 金币、已购战车、升级、会员有效期、改装方案、任务进度存于 localStorage |
| 商业 | 金币礼包、月度订阅（VIP 战车 + 金币加成）、专属品牌广告“NEON RUSH”激励视频 |
| 音效 | 背景音乐、机炮、激光、命中、爆炸、金币、升级、引擎、Boss、界面与冲刺共 12 段音频 |

## 操作

电脑：`WASD` 或方向键驾驶，鼠标瞄准，鼠标左键或空格开火，`Shift` 冲刺，`E` 释放战车技能，
`F`/`J` 快速闪避，`Esc`/`P` 暂停。手机：左下角摇杆控制油门与转向，右下角按钮分别开火、
冲刺、释放技能，界面会自动切换为触控布局。

## 本地开发

```bash
pnpm install
pnpm dev                # http://127.0.0.1:3000
pnpm test               # 客户端单元测试（协议、存档、经济）
pnpm build              # 类型检查 + 生产构建 + 体积预算
```

联机需要在 `.env.local` 中写入服务器地址（不要提交）：

```bash
GAME_MULTIPLAYER_SIGNALING_URL=ws://127.0.0.1:8787/ws
```

然后另开一个终端启动房间服务：

```bash
cd server && pnpm install
PORT=8787 ALLOWED_ORIGINS=http://127.0.0.1:3000,http://localhost:3000 node authoritative_server.mjs
```

开发服务器会把该地址作为 `/multiplayer/bootstrap.json` 提供给前端；生产构建使用
`public/multiplayer/bootstrap.json` 中的 `signalingUrl`，未配置时联机入口会提示“暂不可用”，
单机玩法不受影响。房间服务细节见 [server/README.md](server/README.md)。

## Railway 部署

仓库已包含 `railway.json`，Railway 会启动 `npm --prefix server start` 并探测 `/healthz`。
服务器固定监听 `0.0.0.0`，端口读取 Railway 的 `PORT`。

1. 在 Railway 新建服务并连接本仓库根目录。
2. 部署后设置公开域名，并在 Railway Variables 设置：
   `ALLOWED_ORIGINS=https://m-14253233-oss.github.io`
3. 在 GitHub 仓库的 Settings → Secrets and variables → Actions → Variables 中添加：
   `GAME_MULTIPLAYER_SIGNALING_URL=wss://<Railway域名>/ws`
4. 重新运行 GitHub Pages 部署工作流。

健康检查：`https://<Railway域名>/healthz` 应返回 `{"ok":true,...}`。
WebSocket：`wss://<Railway域名>/ws?room=ROOM` 应可升级连接。

## 目录

```
src/
  main.ts            启动、场景切换、联机接线、存档与结算
  ui/ui.ts           全部中文界面、HUD、弹窗与动作
  ui/touch.ts        手机摇杆与按钮
  game/battle.ts     单机与联机战斗循环、怪物 AI、武器、波次
  game/cars.ts       8 辆战车的程序化 3D 模型与武器/技能数据
  game/levels.ts     四个关卡的场景、光照、雾效与波次
  game/monsters.ts   怪物模型与行为参数
  game/garage.ts     3D 车库展厅
  game/economy.ts    金币、VIP、礼包、广告与任务奖励规则
  engine/            渲染器、输入、主循环、存档、音频
  net/               WebSocket 会话、协议编解码、连接管理
server/              权威房间服务器与协议测试
scripts/smoke.mjs    Playwright 端到端冒烟测试（单机 + 双人联机）
tests/               vitest 单元测试
```

## 冒烟测试

`pnpm build && pnpm preview` 或 `pnpm dev` 后，确保房间服务已启动，运行：

```bash
node scripts/smoke.mjs
```

脚本会依次截图首页、车库、关卡选择、战斗 HUD、商店与联机大厅，检查金币 HUD、开火击杀、
暂停与恢复，并以两个页面跑完一次“创建房间 → 加入 → 开局 → 击杀”的联机流程。

## 资产

Boss 3D 模型、概念参考图与 12 段音频通过 Manus 资产流程登记在 `assets.lock.json` 中，字节
存于 Manus 存储，`pnpm dev`/`pnpm build` 前由 `scripts/manus-game-assets/restore.mjs` 恢复。
其余战车、怪物、场景与车库均为程序化 Three.js 几何体。
