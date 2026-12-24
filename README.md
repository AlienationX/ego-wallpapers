# 本我壁纸（Ego Wallpapers）· uni-app x 蒸汽模式

> 探索壁纸，亦探索自我 —— 基于 **uni-app x（Vapor 蒸汽模式）+ TypeScript** 重构的跨平台壁纸应用，覆盖 Android / iOS / HarmonyOS App 及微信小程序、支付宝小程序、H5。

## 技术栈

- **框架**：uni-app x（`vapor: true`，`vapor-render-target: "bytecode"`，Vue 3 `<script setup lang="ts">`）
- **语言**：TypeScript / UTS
- **状态管理**：Pinia + `pinia-plugin-persistedstate`（适配 `uni.storage`）
- **国际化**：`vue-i18n`（中/英双语，`locale/zh-Hans.json`、`locale/en.json`）
- **样式**：SCSS + 样式隔离 2.0（`common/styles/theme-variables.scss` + `theme.json` 浅色/深色主题）
- **原生扩展**：`uni_modules/`（`ego-wallpaper-manager`、`ego-widget`、`uni-chooseSystemImage`、`uts-openSchema`）
- **官方文档参考css**：https://doc.dcloud.net.cn/uni-app-x/css/
- **官方文档参考api**：https://doc.dcloud.net.cn/uni-app-x/api/
- **官方文档参考组件**：https://doc.dcloud.net.cn/uni-app-x/component/
- **官方文档参考全局文件**：https://doc.dcloud.net.cn/uni-app-x/collocation/pagesjson.html
- **官方文档参考vue**：https://doc.dcloud.net.cn/uni-app-x/vue/

## 目录结构

```text
ego-wallpapers-vapor/
├── api/                    # 统一网络请求封装（request.ts / wallpaper.ts / security.ts / payment.ts）
├── common/styles/          # 主题变量（theme-variables.scss）与公共样式
├── components/             # 公共组件（mdi-icon / glass-* / wallpaper-preview-modal / popup-* 等）
├── constants/              # 全局常量（API_BASE_URL / PICS_BASE_URL 等）
├── docs/migration/         # 迁移清单（checklist.md）、配置核对（config.md）、硬约束（constraints.md）
├── locale/                 # 国际化语言包（zh-Hans / en）
├── nativeResources/        # Android 原生自适应图标（mipmap-anydpi-v26 / drawable）与圆形图标
├── pages/
│   ├── auth/               # 登录、注册、找回密码、修改密码、退出、注销
│   ├── category/           # 分类页
│   ├── creation/           # 创作页
│   ├── guide/              # 首次启动引导页
│   ├── index/              # 首页（Banner / 每日精选 / 桌面 / 头像 / 瀑布流推荐）
│   ├── privacy/            # 启动隐私协议合规弹窗（dialogPage）
│   ├── settings/           # 设置与权限管理（settings / revoke-auth）
│   ├── user/               # 个人中心、编辑资料、偏好、订阅
│   ├── wallpaper/          # 榜单、时间线、专题、详情、公告详情等
│   └── webview/            # 协议与外部网页展示（支持中英切换与原生表格）
├── platform/               # 跨平台能力封装（native.ts / caps.ts）
├── stores/                 # Pinia 状态库（app / user / settings / library / preview / status / theme）
├── uni_modules/            # UTS 原生插件
└── utils/                  # 工具模块（auth / common / encryption / i18n / layout / preview / richText 等）
```

## 快速开始

1. 使用 **HBuilderX 5.31+**（推荐 5.36+）打开本项目目录。
2. 安装依赖：`npm install`。
3. 如需更新图标字体映射：`npm run icons`。
4. 在 HBuilderX 中运行至 Android / iOS / HarmonyOS 真机或模拟器，或提交云端打包。

## 关键文档

- [uni-app x 蒸汽模式 CSS 开发规范（对齐官方 5.38）](docs/css-guide.md)
- [uni-app x 蒸汽模式内置组件开发规范（对齐官方 5.38）](docs/component-guide.md)
- [迁移进度清单](docs/migration/checklist.md)
- [发版关键配置核对](docs/migration/config.md)
- [uni-app x 蒸汽模式开发硬约束](docs/migration/constraints.md)
