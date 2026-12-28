# uni-app x（Vapor 蒸汽模式）CSS 开发规范

> 参考文档：[uni-app x 官方 CSS 文档](https://doc.dcloud.net.cn/uni-app-x/css/)  
> 当前项目基座：**HBuilderX 5.41+**（`vapor: true`，`styleIsolationVersion: "2"`，`vapor-render-target: "bytecode"`，字节码编译规则版本 `3`）

---

## 一、版本能力边界（当前基座 5.41）

| 能力 / 属性 | App 蒸汽模式支持版本 | 当前 5.41 是否可用 | 注意事项 |
|---|---|---|---|
| `border-radius: 50%` | 5.0+ | 可用 | App 蒸汽模式不支持 `rpx`，胶囊圆角用 `999px` |
| `backdrop-filter: blur()` | 5.25+ | 可用 | 仅支持 `none` / `blur()`，**不支持 `saturate()`**，不支持 `flatten` 拍平；5.41 已修复 iOS 暗黑模式灰雾 |
| `@media (prefers-color-scheme)` | 5.25+ | 可用 | 主题查询可用 |
| `calc()` | 5.31+ | 可用 | `+` / `-` 两侧必须有空格，运算长度必须带单位 |
| `@keyframes` / `animation` | 5.31+ | 可用 | 统一使用 `0%` / `100%`；HarmonyOS 拍平暂不支持 `animation`（5.41 已支持拍平 `transition`） |
| `word-break` | 5.31+ | 可用 | 支持 `normal` / `break-all` |
| `gap` / `row-gap` / `column-gap` | 5.33+（Flex）/ **5.41+（Grid）** | 可用 | VDOM 模式不支持 |
| `display: grid` / `grid-*` | **5.41+** | 可用 | 网格布局可用；需注意兼容老版本小程序/Web 习惯 |
| `:root` / `--uni-*` 预置变量 | **5.41+** | 可用 | 支持应用级变量声明及内置组件定制；本项目仍通过根容器 `.theme-light` / `.theme-dark` 维护手动主题切换 |
| `::selection` | **5.41+** | 可用 | 支持 `input`（App 全端）及 `rich-text`/`editor`（Android/HarmonyOS）选区样式 |
| `@media (min-width / orientation / ...)` | **5.41+** | 可用 | 支持视口尺寸、方向、宽高比、像素密度及输入设备查询 |
| `min/max-width` & `min/max-height` 百分比 | **5.41+** | 可用 | App 蒸汽模式支持百分比值 |

---

## 二、核心写法铁律

### 1. 选择器与跨端优先级
- **允许**：`.class`、分组 `.a, .b`、复合 `.a.b`、`page`。
- **禁止**：`*`、标签选择器（除 `page`）、`#id`、`[attr]`、后代/子代/兄弟选择器（` ` / `>` / `+` / `~`）、`::before`/`::after`、`:active`/`:nth-child` 等（点击态改用 `hover-class`）。
- **单 class 覆盖顺序**：当两个单类修改同一属性时，**App 按模板 `class="a b"` 顺序后者覆盖前者，Web/小程序按样式表定义顺序覆盖**。务必让「基础类在前、覆盖类在后」，且两端顺序一致。
- **复合选择器前缀**：`.a.b` 与 `.a.c` 竞争优先级时，**必须共享同一前缀 `.a`**（App 端 `.c.a` 优先级不等同于 `.a.c`）。
- **`!important`**：仅可在 class 样式规则中使用，内联 `style` 不支持。

### 2. 样式不继承与文本截断
- App 端容器 `<view>` 上的 `color`、`font-size`、`font-weight`、`line-height`、`text-align` 等文字样式**不会继承**到子 `<text>`，`inherit` / `unset` 不支持。所有文字样式必须直接写在 `<text>` 自身 class 上。
- **暗黑模式 `<text>` 默认色（5.41+）**：深色主题下未指定 `color` 的 `<text>` 默认为 `#e5e5e5`，在深色模式下的浅色/白色按钮、卡片内部 `<text>` 务必显式指定深色 `color`。
- `lines` CSS 属性在蒸汽模式**已废弃**：
  - 多行省略：`<text class="title" max-lines="2">` + `overflow: hidden; text-overflow: ellipsis;`
  - 单行省略：`white-space: nowrap; overflow: hidden; text-overflow: ellipsis;`（或配 `max-lines="1"`）

### 3. 长度单位与 CSS 函数
- **统一使用 `px` + `flex: 1` / `%`**，不再使用 `rpx`（设计 Token 见 `uni.scss`）。
- 百分比 `%` 在 App 端支持 `width`/`height`/`min-width`/`max-width`/`min-height`/`max-height`(5.41+)/`padding`/`margin`/`top`/`right`/`bottom`/`left`/`flex-basis`/`border-radius`(5.0+)。
- `em` 在 App 端仅 `line-height` 支持；无单位 `line-height: 1.4` 与 `1.4em` 等价。
- **CSS 变量 `var()` 限制**：
  - 禁止定义链：`--a: var(--b)` 不支持；
  - 禁止嵌套回退：`var(--a, var(--b))` 不支持；
  - `transition` 仅长写属性支持 `var()`；
  - 安全区优先使用 `--uni-safe-area-inset-{top,bottom,left,right}` 与 `--status-bar-height`（`--window-top/bottom` 已废弃；`env()` 在 Web 端不感知原生导航栏/TabBar）；5.41+ 新增一批 `--uni-*` 预置变量可用于定制内置组件样式。

### 4. 渐变、阴影与动画
- **渐变**：使用 `linear-gradient(to bottom right, ...)` 等方向关键字，**严禁 `135deg` 角度语法**；禁止 `radial-gradient` 及逗号分隔多层渐变；HarmonyOS 背景不绘制到 `border` 区域。（5.41 已修复 iOS 切换移除渐变残留及渐变至 `transparent` 出现灰带问题。）
- **阴影**：`box-shadow` 仅写 `x y blur color`（3 个长度值），**严禁 `inset` 与第 4 位扩散半径**（HarmonyOS 不支持）。（5.41 已修复 iOS `box-shadow` 导致同节点 `overflow: hidden` 圆角裁剪失效及 Android 半透明背景被阴影染色问题。）
- **动画与过渡**：`@keyframes` 统一写 `0%` / `100%`；**入场动画必须将元素基础态与 `0%` 关键帧严格对齐（如 `opacity: 0; transform: translateY(180px);`），并配 `animation-fill-mode: forwards`**（避免不支持 `both`/`backwards` 导致首帧闪现终态再跳回的“弹出 2 次”抖动，或结束后回弹隐形）；`transition` 结束值不支持百分比。

### 5. `position: fixed` 与 `z-index`
- `z-index` 仅在同层兄弟之间比较（`list-item` 不支持 `z-index`）；App 端 `position: fixed` 元素会被提升至页面根节点参与 `z-index` 比较（与 Web 局部层叠上下文不同）。
- 不支持 `position: sticky`（改用 `<sticky>` 组件）。
- **常驻 Portal 约定**：弹窗/浮层仍推荐保持外层 `position: fixed` 常驻、内层 `position: absolute` + `v-if` 的结构（虽然 5.41 已修复 Android `position: fixed` 重插入状态不同步问题，保持常驻 Portal 写法仍更稳妥）：
  - 外层常驻 `position: fixed; overflow: hidden; pointer-events: none;`（打开时必须给**外层 Portal 自身**加 `.is-open { pointer-events: auto; }`；注意 Vapor Android 端父节点 `pointer-events: none` 会跳过整棵子树，子节点的 `pointer-events: auto` 不生效，小悬浮按钮需按按钮实际尺寸限定外层 Portal 并在显示时开启 `.is-open`）；
  - 内层遮罩与面板使用 `position: absolute` + `v-if`。

### 6. 样式隔离 2.0 与 `externalClasses`
- 禁止 `<style scoped>`。
- 默认策略：页面为 `styleIsolation: 'app'`（可引用全局 class，优先级 页面 > 全局），普通组件为 `styleIsolation: 'isolated'`（完全隔离）。
- 外部定制组件子元素样式时，使用 `defineOptions({ externalClasses: ['xxx-class'] })` 静态声明；注意 HBuilderX 5.36+ 起外部传入的 class 属性值为**空格分隔的字符串**（不再是数组）。

### 7. 拍平（`flatten`）注意事项
开启 `flatten` 性能优化的节点不支持以下 CSS 属性：`animation*`、`backdrop-filter`、`background-clip`、`background-image`、`caret-color`、`overflow`、`pointer-events`、`text-decoration*`、`transition*`、`z-index`。

---

## 三、uni-app x 默认 CSS Reset 速查

| 属性 | uvue-app 默认值 | W3C 默认值 | 开发注意点 |
|---|---|---|---|
| `display` | `flex` | `inline` | 默认弹性布局 |
| `flex-direction` | `column` | `row` | **横向排列必须显式写 `flex-direction: row`** |
| `flex-shrink` | `0` | `1` | 子项默认不收缩，需截断文本或弹性挤压时写 `flex-shrink: 1` / `flex: 1` |
| `box-sizing` | `border-box` | `content-box` | padding/border 计入宽高 |
| `overflow` | `hidden` | `visible` | 需阴影或角标溢出时显式设 `overflow: visible`（仅 `view` 支持） |
| `position` | `relative` | `static` | 子元素绝对定位默认以父容器为参考 |
| `white-space` | `keep`（Web: `pre-line`） | `normal` | 文本内 `\n` 默认换行 |
| `font-size` | `16px` | `medium` | 系统标准逻辑字号 |
| `z-index` | `0` | `auto` | — |
