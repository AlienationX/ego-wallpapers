# 项目开发与 AI 协作规范（ego-wallpapers-vapor）

使用中文回答。

## 项目概述

本项目是「本我壁纸」从 uni-app 向 **uni-app x（蒸汽模式 Vapor）+ TypeScript** 迁移重构后的跨平台应用，目标端涵盖 Android、iOS、HarmonyOS App、微信/支付宝小程序及 H5，后端为 `ego-server`。

## 核心技术约束（必读）

详细规范见 [docs/migration/constraints.md](docs/migration/constraints.md)，日常开发必须严格遵守：

1. **文件与语法**
   - 页面与组件统一使用 `.uvue`，逻辑统一使用 `<script setup lang="ts">`。
   - 禁止选项式 API、`mixin` 与 `this`；跨页状态通信使用 Pinia 或 `uni.$on/$emit`。
   - 模板中禁止直接使用 `$t(...)`，必须在脚本中通过 `const { t } = useI18n()` 后调用 `t(...)`。
   - 原生插件与平台差异使用 `#ifdef APP` / `#ifdef APP-ANDROID` / `#ifdef APP-IOS` / `#ifdef APP-HARMONY` / `#ifdef MP-WEIXIN` / `#ifdef WEB` / `#ifndef WEB` / `#ifdef APP || MP-WEIXIN` / `#ifdef APP && VUE3-VAPOR` 条件编译隔离。

2. **禁止使用的旧版 API / 组件**
   - 严禁使用 `plus.*`、`window`、`document` 等 5+ 或浏览器专有 API。
   - 禁止使用 `uni-icons`、`uni-popup`、`mp-html`，分别使用 `mdi-icon`、自绘弹层 / `dialogPage`、`<rich-text mode="native">` 或原生分段渲染。
   - App 端禁止使用 `v-html`、`wxs`、`renderjs`。

3. **蒸汽模式 CSS 与模板硬约束（基于 HBuilderX 5.38，详见 `docs/css-guide.md`）**
   - **选择器与优先级**：仅支持 `.class`、分组 `.a, .b`、复合 `.a.b` 与 `page`；禁止 `*`、tag、ID、属性、关系选择器及 `::before`/`::after`、`:active`/`:nth-child` 等。**单 class 覆盖顺序**：App 按模板 `class="a b"` 顺序后者覆盖前者，Web/小程序按样式表定义顺序覆盖，务必保持两端一致；**复合选择器**竞争优先级时必须统一相同前缀（如 `.btn.is-active` 与 `.btn.is-disabled`）。
   - **默认 `flex-direction: column` 与样式重置**：所有横向布局必须显式声明 `flex-direction: row`；注意默认 `flex-shrink: 0`、`box-sizing: border-box`、`overflow: hidden`、`white-space: keep`（`\n` 默认换行）。
   - **样式不继承与文本规范**：`<view>` 上写 `color`/`font-size`/`font-weight`/`text-align` 不会继承给子 `<text>`，所有文字样式必须写在 `<text>` 自身 class 上；`<button>` 内不允许包含子元素，复杂按钮请使用 `<view>` + `<text>`。`lines` CSS 属性已废弃，多行省略使用 `<text max-lines="N">` + `text-overflow: ellipsis`，单行省略配合 `white-space: nowrap` 或 `max-lines="1"`。
   - **单位、函数与版本边界（统一使用 `px`）**：全面使用 **`px` + `flex: 1` / `%`**，不再使用 `rpx`（设计 Token 见 `uni.scss`）。当前 **5.38** 已支持 `calc()`（5.31+，`+`/`-` 两侧须空格且带单位）、`@keyframes`（5.31+，统一用 `0%`/`100%`）、`word-break`（5.31+）、`gap`（5.33+）、`border-radius: 50%`（5.0+）、`backdrop-filter: blur()`（5.25+，不支持 `saturate()`）；**5.41+ 特性**（`display: grid`、`:root`、`::selection`、`@media (min-width)`）在升级基座前暂不使用。禁止 `100vh`/`vw`、`linear-gradient(135deg, ...)`（须用 `to bottom right` 等方向关键字）、`--a: var(--b)` 或 `var(--a, var(--b))` 嵌套变量、`box-shadow` 的 `inset` 与第 4 位扩散半径（HarmonyOS 不支持）。安全区优先用 `--uni-safe-area-inset-*` / `--status-bar-height`，页面铺满首屏使用 `getPageMinHeight()` 动态绑定 `:style="{ minHeight: pageMinHeight }"`。
   - **定位与 `fixed` 弹层规范**：App 端 `position: fixed` 会提升到页面根节点比较 `z-index`；禁止在 `position: fixed` 元素上直接写 `v-if`/`v-show`（规避 Vapor 5.38 Android 线程竞态导致隐形遮罩锁死点击），弹层/浮层统一采用「常驻 `position: fixed` Portal（`pointer-events: none` / `.is-open` 切 `auto`）+ 内层 `v-if`」。
   - **滚动、表单与内置组件（详见 `docs/component-guide.md`）**：
     - `<scroll-view>` 使用 `direction="vertical"` / `"horizontal"` 与 `bounces`，禁止废弃的 `scroll-y` / `scroll-x` / `rebound` / `type="nested"`；`<text>` 禁止废弃的 `space` / `decode`。
     - `<rich-text>` 在 App 蒸汽模式必须显式指定 `mode="native"`（默认 `"web"` 会创建重型 WebView）；`<picker mode="date">` 需做 `.replace(/\//g, '-')` 兼容支付宝斜杠日期。
     - `<input>` 按语义使用 `type="search"` / `"email"` / `"tel"`；`<slider>` 统一用 kebab-case 属性（`active-color`/`background-color`）且不在 iOS 上设 `padding`。
     - `<share-element>` 在 App 蒸汽模式暂不支持；`<waterflow>` 仅 App 蒸汽模式支持；纯静态高频展示节点可按 `docs/component-guide.md` 限制评估启用 `flatten` 拍平优化。
   - **样式隔离**：禁止 `<style scoped>`，使用样式隔离 2.0（`defineOptions({ styleIsolation, externalClasses })`，5.36+ 外部类属性值为空格分隔字符串）。

4. **隐私合规与安全**
   - App 启动时在 `App.uvue` `onLaunch` 通过 `uni.getPrivacySetting` 检查授权，未授权时通过 `uni.openDialogPage({ url: '/pages/privacy/index' })` 弹出隐私指引，用户同意前禁止调用 `uni.getDeviceInfo`、广告 SDK 等涉及隐私的接口。
   - 弹窗页（`dialogPage`）内受样式隔离影响，需显式使用浅色/深色单类名样式，不依赖根页面注入的 CSS 变量。
   - `dialogPage` 内打开外部协议链接在 App 端使用 `uts-openSchema` 插件的 `openSchema(url)`。

5. **接口与存储约定**
   - 接口基础地址配置在 `constants/index.ts`（`API_BASE_URL` / `PICS_BASE_URL`）。
   - 接口统一返回 `{ code, data, message }`，`code === 200` 表示成功；鉴权通过 `stores/user.ts` 与 `api/request.ts` 自动携带。
