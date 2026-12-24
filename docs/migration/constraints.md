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

## 三、CSS 与模板限制（App 端，基于 HBuilderX 5.38 蒸汽模式）

> 完整规则、版本能力矩阵与官方 CSS Reset 默认值表请查阅 [docs/css-guide.md](../css-guide.md)。

- **选择器与优先级**：支持 `.class`、分组 `.a, .b`、复合 `.a.b` 与 `page`；禁止 `*`、tag、`#id`、`[attr]`、关系选择器（` ` / `>` / `+` / `~`）、`::before`/`::after`、`:active`/`:nth-child` 等（点击态改用 `hover-class`）。
  - **单 class 覆盖顺序**：App 按模板 `class="a b"` 顺序后者覆盖前者，Web/小程序按样式表定义顺序覆盖，务必保持「基础类在前、覆盖类在后」且两端顺序一致。
  - **复合选择器前缀**：`.a.b` 与 `.a.c` 竞争优先级时必须统一相同前缀 `.a`（App 端 `.c.a` 优先级不等同于 `.a.c`）。
- **布局、单位与版本边界**：布局使用 **flex + 绝对定位**；**单位统一使用 `px`（配合 `flex: 1` / `%` 弹性适配，不再使用 `rpx`）**（`em` 在 App 仅 `line-height` 支持，无单位 `line-height` 与 `em` 等价）。详见 [uni-app x 长度单位文档](https://doc.dcloud.net.cn/uni-app-x/css/common/length.html) 与 `uni.scss` 中的 px Token。
  - **当前 5.38 已支持**：`border-radius: 50%`（5.0+，胶囊圆角用 `999px`）、`backdrop-filter: blur()`（5.25+，不支持 `saturate()`）、`calc()`（5.31+，`+`/`-` 两侧必须空格且带单位）、`@keyframes`（5.31+，统一用 `0%`/`100%`）、`word-break`（5.31+）、`gap` / `row-gap` / `column-gap`（5.33+）。
  - **5.41+ 特性（升级基座前暂不使用）**：`display: grid`、`:root`、`::selection`、`@media (min-width / orientation / aspect-ratio)`。
- **默认 `flex-direction: column` 与重置值**：所有横向排列容器必须显式声明 `flex-direction: row`；同时注意默认 `flex-shrink: 0`、`box-sizing: border-box`、`overflow: hidden`、`white-space: keep`（`\n` 默认换行）。
- **文本与省略号**：`<view>` 或 `<slot>` 内直接放文本在 App 端不会继承父样式；样式**不继承**，`inherit`/`unset` 不支持，文字样式（`color`/`font-size`/`font-weight`/`text-align`）必须直接写在 `<text>` 的 class 上。`lines` CSS 属性**已废弃**，多行省略改用 `<text max-lines="N">` + `text-overflow: ellipsis`；单行省略需配 `white-space: nowrap` 或 `max-lines="1"`。
- **横滑 `<scroll-view direction="horizontal">`** 内部应包裹一层 `display: flex; flex-direction: row` 的容器（子项 `flex-shrink: 0`）。
- **多语言模板写法**：蒸汽模式不支持模板内直接调用 `$t(...)`，必须在 `<script setup>` 中 `const { t } = useI18n()` 后在模板使用 `t(...)`。
- **页面滚动与高度**：页面根容器**禁止写 `flex: 1` 或 `min-height: 100%` / `100vh`**；需要铺满首屏背景时，用 `getPageMinHeight()` 动态绑定 `:style="{ minHeight: pageMinHeight }"`。安全区优先使用 `--uni-safe-area-inset-*` 与 `--status-bar-height`（`--window-top/bottom` 已废弃）。
- **不支持/需规避的 CSS**：`vh`/`vw`/`rem`、`lines`、`filter: blur`、`mask-image`、`mix-blend-mode`、`position: sticky`（改用 `<sticky>` 组件）、`linear-gradient` 角度值（如 `135deg`，需改用 `to bottom right` 等方向关键字）与多图层逗号渐变、`box-shadow` 的 `inset` 及第 4 位扩散半径（HarmonyOS 不支持）、CSS 变量定义链 `--a: var(--b)` 与嵌套回退 `var(--a, var(--b))`、`transition` 结束值百分比及简写内 `var()`。
- **样式隔离 2.0**：`scoped` 不支持；页面默认 `styleIsolation: 'app'`，普通组件默认 `'isolated'`；组件暴露子元素样式使用 `defineOptions({ externalClasses: ['xxx-class'] })`（HBuilderX 5.36+ 属性值为空格分隔字符串）。
- **`z-index` 与 `position: fixed`**：`z-index` 仅同层兄弟生效（`list-item` 不支持 `z-index`）；App 端 `position: fixed` 元素会提升至页面根节点参与 `z-index` 排序。**禁止在 `position: fixed` 节点上直接使用 `v-if`/`v-show`**（规避 Vapor 5.38 Android 视图挂载竞态），弹层/浮层统一采用「常驻 `position: fixed` Portal + 内层 `v-if`」。
- **`!important`**：仅 class 选择器内支持，内联 `style` 不支持。

### 毛玻璃与视觉降级

- 官方 HBuilderX 5.25+ App 蒸汽模式已原生支持 `backdrop-filter: blur()`（仅支持 `none` 与 `blur()`，不支持 `saturate()`，且不支持 `flatten` 拍平）。
- `#ifdef H5 || MP`：可使用完整 `backdrop-filter`（含 `saturate()`）。
- `#ifdef APP`：可按需使用纯 `backdrop-filter: blur(Npx)` 或采用高不透明实底 + `linear-gradient` + 预模糊图（`utils/blur.ts` StackBlur）的轻量高质感方案。

## 四、组件替换与内置组件约束

> 完整内置组件兼容性矩阵与 `flatten` 拍平规则见 [docs/component-guide.md](../component-guide.md)。

| 老组件 | 替代 |
|---|---|
| `uni-icons`（166 处） | uni-ui x 的 uni-icons（或本项目 `mdi-icon`） |
| `uni-popup`（24 处） | 常驻 `position: fixed` Portal 自绘弹层 / `page-container`（注意小程序同页同时仅限 1 个；iOS 左滑需配 `swipeBackAsBackPress: true`） |
| `mp-html`（3 处） | `<rich-text mode="native">`（**必须显式写 `mode="native"`**，默认 `"web"` 会走重型 WebView）或原生分段渲染 |
| `uni-load-more` / `uni-rate` / `uni-swipe-action` | uni-ui x 版本或轻量化自绘组件 |
| `scroll-view` 长列表 / 瀑布流 | 长列表用 `list-view` + `list-item`（`v-for` 带 `:key`）；App 端瀑布流可用 `waterflow` + `flow-item`（非 App 保持双列 Flex） |
| 自定义 tabBar（`custom: true`） | `pages.json` 声明 `tabBar`（`custom: true`）+ `uni.hideTabBar()` 隐藏原生栏 + `uni.switchTab` 切换，保持 4 个 Tab 页保活缓存 |

- **组件选型与避坑**：
  - `<share-element>` 在 App 蒸汽模式暂不支持，暂不替代自定义转场动画。
  - `<picker mode="date">` 回调需将 `/` 替换为 `-` 兼容支付宝小程序。
  - `<input>` 按语义使用 `type="search"` / `"email"` / `"tel"`（`inputmode` 5.0+ 已废弃）；`<slider>` 统一 kebab-case 属性且 iOS 不支持 `padding`。
  - `<ad>` 官方支持 Android / iOS / 微信小程序（Web / 支付宝 / HarmonyOS 暂不支持）。
  - `flatten` 拍平仅适用于无事件、无 `background-image`、无 `pointer-events`、无 `fixed`、无动画的纯展示 `view`/`text`/`image` 节点。

## 五、第三方库

- **Pinia**：蒸汽模式全平台可用。
- **vue-i18n**：蒸汽模式全平台可用（内置 11.4.6）。
- **pinia-plugin-persistedstate**：需把 storage 换成 `uni.storage` 适配器（老项目已适配）。
- **crypto-js**：**不可用**（CommonJS/UMD 模块，uni-app x 不支持）。经核查 `ego-server` 后端未使用 AES 加解密，原项目仅用于本地 Token 混淆；现已在 `utils/encryption.ts` 改为纯 TS 实现的 `XOR + Hex` 可逆混淆（如后续需硬件级强加密，App 端再接 Keystore/Keychain uts 插件）。
- **vuetify**（`stores/adapter.js`）：死代码，删除。
- `Intl.NumberFormat/DateTimeFormat`：App JS 引擎待验证，需自写兜底。

## 六、uts 插件（可复用，需真机回归）

- `ego-wallpaper-manager`、`ego-widget`、`uni-chooseSystemImage`：标准模式 uts API 插件，直接复用。
- 注意：uni-app x Android 每页一个 Activity，插件内 Activity 相关代码需验证。
- `c-permission-listener`：**不可直接使用**（内部强依赖 `plus.android.runtimeMainActivity()` 与 `plus.nativeObj.View` 悬浮窗）。**是否需要**：若需上架国内 Android 应用市场（华为/小米/OPPO/vivo/应用宝等），**需要**在请求敏感权限时同步展示用途说明，需在 S6 阶段改用 `UTSAndroid` 权限 API + `uni.openDialogPage` 顶部浮层重写；iOS / 鸿蒙 / 小程序由系统托管，无需该组件。
- 鸿蒙门槛 API 20+（鸿蒙 6.0）；iOS 15+；Android 6.0+。

## 七、平台差异（App vs 小程序）

- 小程序无蒸汽模式，CSS 限制放宽，毛玻璃可保留 → 用条件编译分流。
- 微信登录/分享/支付/广告在 App 走 uts 插件/uni-ad，小程序走 wx 宿主，需条件编译隔离。
