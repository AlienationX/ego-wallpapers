# 迁移阶段清单（每阶段验收）

> 原则：先老工程可验证的在老工程改；每阶段新开 AI 会话；产物 = 阶段小结 md + 编译通过 + 单测通过。
> 状态说明：`[x]` 已完成；`[~]` 部分完成/待真机验证；`[ ]` 未开始。

## S0 基建（已完成）
- [x] manifest.json 对齐（appid / 版本 / 暗黑 / 小程序 / 鸿蒙签名）
- [x] 目录骨架：`types/` `constants/` `platform/` `utils/` `common/styles/` `docs/migration/`
- [x] `theme.json` + `uni.scss` + `theme-variables.scss` 主题 token
- [x] `constants/` 常量、`utils/` 纯工具 TS 化
- [x] `platform/` 能力收口骨架
- [x] 删除死代码（`stores/adapter.js` vuetify）—— vapor 工程 stores 下无 adapter.js
- [x] `crypto-js` 清理：uni-app x 不可用，已改用纯 TS `XOR + Hex` 混淆（`utils/encryption.ts`），并从 `package.json` 移除 `crypto-js` 与 `@types/crypto-js`

## S1 工程基座（已完成）
- [x] `main.ts`：Pinia + vue-i18n + 持久化 + 全局 `mdi-icon`
- [x] `App.uvue`：onLaunch/onShow 逻辑，剥离 plus（主题/语言/深链 TODO）
- [x] `locale/` 语言包复制（en / zh-Hans + uni-app 内置包）
- [x] `mdi-icon` 组件迁移（样式隔离 2.0）

## S2 platform 层（已完成，待真机验证）
- [x] `platform/native.ts`：设壁纸/自动换壁纸 → 接 uts（ego-wallpaper-manager）；小组件/深链留待 S6
- [x] `platform/caps.ts`：能力探测（`hasCap` + `#ifdef APP` 降级）
- [x] `utils/layout.ts`：状态栏/导航栏/安全区测量（`uni.getWindowInfo`，无 plus 反射）
- [x] `utils/theme.js` → `uni.setAppTheme` + theme.json（逻辑在 App.uvue + stores/theme.ts）

## S3 数据层（已完成，流式待真机验证）
- [x] `api/request.ts` 通用请求（鉴权/错误码/`ApiResponse<T>`/token 刷新/上传）
- [~] `api/stream.ts` 流式：实现在 `request.ts` 内 `streamRequest`（H5 fetch + App/MP enableChunked，待真机验证）
- [x] `api/modules/*`：`wallpaper.ts`（全部业务接口）+ `security.ts`
- [x] `stores/*`：settings/app/user/theme/status/library（adapter 已删除；counter.js 演示代码不迁移）
- [~] `hooks/*`：`useSystem.js` 原为空；`useAd.js`（插屏/激励视频）属 S6 uni-ad x，暂缓

## S4 基础组件（已完成，本轮补齐首页依赖）
- [x] `mdi-icon`、`empty-state`、`glass-*` 系列、`nav-bar` 等公共组件
- [x] `rotate-loading`、`fab-back-top`、`notification-sheet`（首页依赖，本轮迁移）
- [x] `uni-icons`/`uni-popup` 等三方替换
- [x] `mp-html` → rich-text

## S5 页面（进行中 —— 4 个 tabbar 页已迁移并完成目录重组）
- [x] `pages/index/index`、`pages/category/index`、`pages/creation/index`、`pages/user/index`（4 个 Tabbar 页已修复横排/文本渲染/背景铺满/主题状态栏与 Logo 资源）
- [x] `pages/wallpaper/top`、`pages/wallpaper/timeline`、`pages/wallpaper/subjects`、`pages/wallpaper/subject-detail`（排行榜 / 时间线 / 专题列表 / 专题详情已迁移并注册）
- [x] `pages/settings/settings`（设置页，含主题/语言/预览模式自绘弹层、白名单缓存清理）
- [x] 目录结构标准化（主流 `pages/{模块}/index.uvue`）：
  - tabbar：`pages/index/index`、`pages/category/index`、`pages/creation/index`、`pages/user/index`
  - 子页面规划：`pages/wallpaper/*`（preview/classlist/search/timeline/notice-detail/favorite/download/rate/history/watch-later）、`pages/auth/*`、`pages/member/*`、`pages/settings/*`
- [x] `pages.json` 注册 4 个 tabbar 页（自定义 tabBar，不声明 `tabBar` 节点；`navigationStyle: custom`）
- [ ] 其余页面 + 子包（auth/member/settings/access/webview）
- [ ] canvas 页面：puzzle/frosted/workbench（W3C canvas 重写）
- [ ] 删除 `pages/test` 8 个测试页
- 验收：每页真机跑通

### 本轮补充产物
- `stores/library.ts`、`api/payment.ts`
- `components/rotate-loading`、`fab-back-top`、`notification-sheet`、`classify-grid`、`popup-redeem-code`
- 迁移策略：`uni-icons` → `mdi-icon`；`uni-popup` → 自绘 v-if 弹层；`bubble-tooltip`/`popup-navigation-dialog` → `uni.showModal`；CSS `grid`/伪类/tag 选择器 → flex + class；`backdrop-filter` → App 端实底降级
- TODO(S6)：`custom-ad` 广告位、深链/小程序跳转暂缓

## S6 原生能力 + 商业化
- [ ] 设壁纸 / 自动换壁纸 / 小组件 / 深链（uts）
- [ ] 广告：激励视频 / 插屏 / 自定义模板（uni-ad x，adpid 复用验证）
- [ ] 微信登录 / 分享 / 支付、华为登录/支付、苹果 IAP
- [ ] 隐私协议自建弹框（`uni.getPrivacySetting` + `dialogPage`）
- 验收：真机 + 广告填充率实测

## S7 回归与发版
- [ ] Android / iOS / HarmonyOS 三端回归
- [ ] H5 / 微信小程序 / 支付宝小程序回归
- [ ] `versionCode` 升到 ≥ 157 再发版
- [ ] 图标、启动图、URL scheme、包名核对
