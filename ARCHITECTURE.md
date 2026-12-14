# 可扩展网页 RPG 架构

浏览器仍从 `dist/index.html` 加载 `dist/app.js`。`app.js` 只组合系统、连接当前校园内容和驱动渲染循环；新增机制应进入 `dist/game/`，避免重新形成单一脚本。

## 模块边界

| 领域 | 模块 | 扩展方式 |
| --- | --- | --- |
| 地图与区域 | `world-data.js`、`game/world/map-ui.js`、`renderer.js` | 在 `locations`、`entrances`、`interactionPoints` 中增加数据；新区域使用独立数据文件和 renderer |
| 玩家控制 | `game/systems/input.js` | 添加输入映射或控制方案，不直接操作剧情 |
| 碰撞 | `game/systems/collision.js` | 每个区域或室内场景提供 `isBlocked` 策略 |
| 交互与事件 | `game/content/room-interactions.js`、`game/core/events.js` | 场景内容由独立内容模块提供；系统通过事件通信，数据规则由规则引擎执行 |
| 时间 | `game/systems/time.js` | 增加时段、日历或天气时保持状态单向推进 |
| 剧情、任务与物品 | `game/systems/story.js`、`game/data/game-data.js` | 使用 flag、quest、inventory 和条件，不在 UI 回调中散落全局变量 |
| 音频 | `game/systems/audio.js` | 环境音、音乐、效果音通过统一接口播放 |
| UI | `game/ui/game-ui.js` | DOM、对话、提示和加载反馈集中在 UI adapter |
| 资源加载 | `game/systems/resources.js` | 新资源组通过加载系统报告进度和错误 |
| 存档 | `game/systems/save.js`、`game/core/state.js` | 存档包含 schema 版本，后续升级通过迁移函数处理 |

## 数据驱动约定

- 地点、入口、交互点使用稳定 `id`，剧情只引用 `id`。
- 触发条件放在 `STORY_RULES` 或对应区域的数据文件，动作由规则引擎分派。
- NPC、任务、物品和对话应分别保存为数据定义，运行时系统只解释这些定义。
- 大地图按区域拆成独立数据与资源清单；区域切换通过事件传递，不互相导入 UI。
- 新系统从 `GameEvents` 订阅领域事件，不直接依赖其他系统的内部变量。

## 当前兼容性

本次重构保留原来的 Canvas 2.5D 渲染、八方向行走、寻路、碰撞、室内互动、昼夜和睡眠流程。存档、任务和物品接口已经建立，但当前版本不会自动读写存档，也不会改变玩家已有体验。
