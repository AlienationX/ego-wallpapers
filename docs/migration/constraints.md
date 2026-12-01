# 迁移硬约束（AI 迁移前必读）

> 目标：`ego-wallpapers`（uni-app / vue3）→ `ego-wallpapers-vapor`（uni-app x 蒸汽模式，TS）。
> 覆盖：App 三端（Android / iOS / HarmonyOS）+ 微信/支付宝小程序。
> 环境要求：HBuilderX 5.31+（推荐 5.36），manifest 蒸汽模式已开启（`vapor: true`，`vapor-default-script-lang: "ts"`）。

## 一、语言与框架

- 全部 `.vue` → `.uvue`；逻辑用 **TS**（`lang="ts"` 或默认 ts）。
- 仅支持 **Vue3 组合式 API（`<script setup>`）**；禁止选项式、mixin。
- 状态管理用 **Pinia**；多语言用 **vue-i18n**（内置 11.4.6，`locale/` 目录方式）。
- 禁止 `this`；跨页通信用 Pinia / 事件，不用 `page.$vm`。

## 二、API 禁用/替换清单

| 老代码 | uni-app x 替代 | 备注 |
|---|---|---|
| `plus.*`（全部） | 内置 API / uts 插件 | 见下方 plus 专项表 |
| `uni.createCanvasContext` | `uni.createCanvasContextAsync` / `getContext('2d')` | App 已废弃老 API |
| `uni.canvasToTempFilePath` | `ctx.toDataURL()` | 或整页用 `takeSnapshot` |
| `uni.canvasGetImageData` / `canvasPutImageData` | W3C canvas API | 重写适配层 |
| `uni.getSystemInfoSync` | `uni.getWindowInfo` / `getDeviceInfo` / `getAppBaseInfo` | 仍可用但推荐新 API |
| `uni.share` | `uni.shareWithSystem` 或 uts 微信分享 | 5+ API 无 |
| `uni.onThemeChange` | `uni.onOsThemeChange` / `onAppThemeChange` | |
| `uni.getMenuButtonBoundingClientRect` | 小程序专用，App 端用窗口信息 + safeArea | |
| `#ifdef APP-PLUS` | `#ifdef APP`（或 `APP-ANDROID`/`APP-IOS`/`APP-HARMONY`） | |
| `wx.*` / `wxs` / `renderjs` | `uni.*` / Element API | App 不支持 wxs/renderjs |

### plus 专项（26 个文件，逐项替换）

| 文件 | 用法 | 替代 |
|---|---|---|
| `utils/system.js` | `plus.android.*` 反射改状态栏/导航栏/decorView | 重写：manifest + safeArea + `uni.setAppTheme`，砍掉 78 处反射 |
| `common/core.js` | `plus.android` 调 WallpaperManager 设壁纸 | 迁入 `ego-wallpaper-manager` uts 插件 |
| `api/request.js` | `plus.net.XMLHttpRequest` 流式 | 验证 `uni.request({ enableChunked })` 或写 uts 插件 |
| `utils/theme.js` | `plus.navigator.setStatusBarStyle`、`plus.webview` | `uni.setAppTheme` + theme.json，整体删除 |
| `App.vue` | `plus.globalEvent newintent` 深链 | uts 插件 / 官方深链方案 |
| `settings.vue` | `plus.cache.calculate/clear` | 无等价，砍功能或 uts |
| `rotate.vue` | `plus.io.convertLocalFileSystemURL` | uts 插件统一处理 |
| `app-splash-screen` | `plus.navigator.closeSplashscreen` | manifest splashScreens + 首屏组件 |

## 三、CSS 限制（App 端）

- **只支持 class 选择器**（简单/分组）；禁止 tag、`#id`、`[attr]`、关系选择器、伪元素、伪类。
- 布局仅 **flex + 绝对定位**；单位仅 **px / rpx / %**（line-height 可 em）。
- `scoped` 不支持 → 用**样式隔离策略 2.0**（`styleIsolation` 在 `defineOptions`）。
- **`backdrop-filter` / `filter: blur` / `mask-image` / `mix-blend-mode` 不支持**（本项视觉核心，见下）。
- 样式**不继承**；`inherit`/`unset` 不支持；文字样式必须写在 `<text>` 上。
- `z-index` 仅同层兄弟生效；`position: fixed` 需按官方 position 文档核对。
- `!important` 仅 class 选择器内支持；内联 style 不支持。

### 毛玻璃降级（P0 视觉）

`backdrop-filter` 163 处 / `filter: blur` 162 处 / 44 文件。方案：
- 抽 `glass-card` / `glass-nav` / `glass-tabbar` 公共组件 + `styles/glass.scss`。
- `#ifdef H5 || MP`：保留 `backdrop-filter`。
- `#ifdef APP`：高不透明实底 + `linear-gradient` + 预模糊背景图（复用 `utils/blur.js` 的 StackBlur）。

## 四、组件替换

| 老组件 | 替代 |
|---|---|
| `uni-icons`（166 处） | uni-ui x 的 uni-icons（或本项目 `mdi-icon`） |
| `uni-popup`（24 处） | 内置 `page-container` / uni-popup x |
| `mp-html`（3 处） | `rich-text` / 自建富文本组件 |
| `uni-load-more` / `uni-rate` / `uni-swipe-action` | uni-ui x 版本 |
| `scroll-view` 长列表 | `list-view` + `list-item`（v-for 带 `:key`） |
| 自定义 tabBar（`custom: true`） | 不声明 tabBar，自绘 + `reLaunch` 替代 `switchTab` |

## 五、第三方库

- **Pinia**：蒸汽模式全平台可用。
- **vue-i18n**：蒸汽模式全平台可用（内置 11.4.6）。
- **pinia-plugin-persistedstate**：需把 storage 换成 `uni.storage` 适配器（老项目已适配）。
- **crypto-js**：纯 JS，可用（需 `@types/crypto-js`）。
- **vuetify**（`stores/adapter.js`）：死代码，删除。
- `Intl.NumberFormat/DateTimeFormat`：App JS 引擎待验证，需自写兜底。

## 六、uts 插件（可复用，需真机回归）

- `ego-wallpaper-manager`、`ego-widget`、`uni-chooseSystemImage`：标准模式 uts API 插件，直接复用。
- 注意：uni-app x Android 每页一个 Activity，插件内 Activity 相关代码需验证。
- `c-permission-listener`：JS + 原生回调，需重写为 uts。
- 鸿蒙门槛 API 20+（鸿蒙 6.0）；iOS 15+；Android 6.0+。

## 七、平台差异（App vs 小程序）

- 小程序无蒸汽模式，CSS 限制放宽，毛玻璃可保留 → 用条件编译分流。
- 微信登录/分享/支付/广告在 App 走 uts 插件/uni-ad，小程序走 wx 宿主，需条件编译隔离。
