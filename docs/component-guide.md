# uni-app x（Vapor 蒸汽模式）内置组件开发规范

> 参考文档：[uni-app x 官方组件文档](https://doc.dcloud.net.cn/uni-app-x/component/)  
> 当前项目基座：**HBuilderX 5.38**（`vapor: true`，`styleIsolationVersion: "2"`）

---

## 一、全局属性与事件规范

### 1. `flatten` 拍平属性（Vapor 专有性能优化）
- 仅 `view`、`text`、`image` 支持，且为**初始化属性（不可动态修改）**。
- **适用场景**：壁纸卡片内的纯静态文字、徽章、分隔线、无动画纯展示图片等高频重复节点，开启后直接绘制在父层，显著减少原生 View 创建数量。
- **严禁使用 `flatten` 的场景**：
  - 节点绑定了点击/触摸事件（`click`、`touch*`、`longpress`）或 `hover-class`、`user-select`；
  - 节点需要调用 `takeSnapshot` 截图；
  - 节点使用了 `background-image`、`pointer-events`、`position: fixed`、GIF/WebP 动图或需保持矢量缩放的 SVG；
  - 节点在 HarmonyOS 端依赖 `z-index`，或父 `view` 对非拍平子元素依赖 `transform` / `overflow` / `opacity`。

### 2. `data-*` 与全局事件差异
- 5.21+ 起 `dataset` 统一为 `UniDOMStringMap`；App 蒸汽模式不支持 `UniElement.getAttribute('data-*')`，统一通过 `dataset` 访问。
- 点击行为差异：App 端手指在组件内移动不会取消 `click`/`tap`（移出区域才取消），Web 端移动即取消。
- 支付宝小程序触摸事件不含 `stopPropagation`/`preventDefault`，`longpress` 不含 `touches`。
- 4.0+ 事件类型统一带 `Uni` 前缀（如 `UniSliderChangeEvent`、`UniTouchEvent`），小程序端仅作为 TS 类型不可用于 `instanceof`。

---

## 二、常用内置组件规范与避坑

| 组件 | 规范写法与注意事项 |
|---|---|
| `<view>` | 点击态使用 `hover-class`（替代不支持的 `:active`）；注意 iOS / HarmonyOS / 小程序不支持透传 `hover-stay-time` / `hover-start-time` / `hover-stop-propagation` |
| `<text>` | 蒸汽模式**已废弃 `space`、`decode`**（改用 CSS `white-space`）；`selectable` 改用 `user-select`；多行省略使用 `max-lines`；所有文本样式必须直接写在 `<text>` 上 |
| `<image>` | Android 默认懒加载不可关，`lazy-load` 仅在 page 与 `scroll-view` 中有效；SVG 在 `scaleToFill`/`aspectFit`/`aspectFill`/`widthFix`/`heightFix` 且未拍平时保持矢量 |
| `<scroll-view>` | 蒸汽模式**已废弃 `scroll-x`/`scroll-y`/`rebound`/`type="nested"`**，统一使用 `direction` + `bounces`；Android 蒸汽支持 `android-overscroll`；Web 蒸汽不支持 `scroll-view` 下拉刷新 |
| `<input>` / `<textarea>` | `inputmode` 5.0+ 已废弃，按语义直接使用 `type`（搜索框用 `type="search"` + `confirm-type="search"`，邮箱用 `type="email"`，手机号用 `type="tel"`） |
| `<slider>` | 统一使用 kebab-case 属性：`active-color` / `background-color` / `block-size` / `block-color`；**iOS 端不支持给 `<slider>` 设置 CSS `padding`** |
| `<rich-text>` | **`mode` 默认为 `"web"`**，在 App 蒸汽模式下**必须显式设置 `mode="native"`** 以启用 C 语言原生高性能渲染；尽量避免在长列表中大量替代 `<text>` |
| `<picker>` | 5.08+ Android/iOS 原生支持；使用 `mode="date"` 时必须对 `e.detail.value` 执行 `.replace(/\//g, '-')`，兼容支付宝小程序返回的 `YYYY/MM/DD` 格式 |
| `<canvas>` | 使用新版 W3C 2D 规范（`type="2d"`），配合 `uni.createCanvasContextAsync`；指定 `type="2d"` 时无需再写冗余 `canvas-id`（若无需兼容老版 API）；简单截图/海报场景在 App 端可直接用 `view.takeSnapshot()` |
| `<swiper>` | 蒸汽模式定制指示点推荐 `indicator-style` / `indicator-active-style`；支持 `disable-touch`、`previous-margin`/`next-margin` |
| `<button>` | 蒸汽模式 `<button>` 内禁止嵌套子元素，仅允许纯文本；复杂图标+文字按钮统一用 `<view>` + `<text>` + `hover-class` |
| `<ad>` | 支持 Android 4.31+、iOS 4.31+、微信小程序 4.41+；Web / 支付宝 / HarmonyOS 平台暂不支持（按业务需要做好条件编译与降级） |

---

## 三、原生高性能与特色组件选型指南

| 组件 | 平台支持（Vapor 5.38） | 选型建议 |
|---|---|---|
| `<list-view>` + `<list-item>` | Android / iOS / HarmonyOS / Web / 微信（支付宝不支持） | 历史、评分、专题、下载等长列表场景的原生视图回收方案；注意 `list-item` 不支持 `z-index` |
| `<waterflow>` + `<flow-item>` | **仅 App 三端**（Android / iOS / HarmonyOS） | 首页推荐、分类列表、收藏等壁纸瀑布流在 `#ifdef APP` 下的高性能演进方案；非 App 端保持双列 Flex 布局 |
| `<sticky-header>` / `<sticky-section>` | App 三端 / Web（小程序需 5.41+） | 必须作为 `<list-view>` 子节点，用于按日/按组吸顶（蒸汽模式不支持 `padding` 属性，改用子元素样式） |
| `<page-container>` | 全端 5.02+（微信 4.41+、支付宝 5.31+） | 官方替代 `uni-popup`，可原生拦截返回键/侧滑关闭弹层（iOS 需在 `pages.json` 配 `swipeBackAsBackPress: true`；小程序同页同时仅限 1 个） |
| `<glass-effect-view>` | **仅 iOS 5.25+** | iOS 26+ 原生 Liquid Glass 液态玻璃材质（iOS 26 以下降级系统毛玻璃），适合 `#ifdef APP-IOS` 顶部返回/胶囊按钮升级 |
| `<match-media>` | 全端 5.0+ | 折叠屏、iPad、横屏宽屏适配容器（响应 2027 年 4 月宽屏强制适配规范） |
| `<share-element>` | **App 蒸汽模式与 Web 暂不支持**（仅 VDOM 与微信小程序支持） | **避坑提示**：当前蒸汽模式请继续使用自定义共享元素缩放转场，暂不切换至 `<share-element>` |
