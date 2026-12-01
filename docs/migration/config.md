# 关键配置清单（绑定广告/微信/支付/上架）

> 迁移后必须与老项目保持完全一致，否则广告聚合平台、微信、支付需重新申请。

## 已对齐（写入 manifest.json）

| 项 | 值 |
|---|---|
| appid | `__UNI__098B24F`（uni-ad 广告位绑定它，已复用） |
| name / description | 本我壁纸 / 探索壁纸，亦探索自我。 |
| versionName / versionCode | 1.5.6 / 156 |
| 微信小程序 appid | `wx74c392f8525b9268` |
| 鸿蒙 bundleName | `com.ego.app.hmos.wallpaper`（签名证书已原样复制） |

## ⚠️ 待你在 HBuilderX 可视化界面确认（我未写源码，避免埋雷）

| 项 | 老项目线索 | 必须一致的原因 |
|---|---|---|
| **Android 包名** | 推断 `com.ego.wallpaper`（ego-widget 广播 action 前缀） | 广告媒体位/微信/覆盖安装 |
| **iOS bundleId** | manifest 未暴露，需可视化确认 | 同上（iOS） |
| **URL Schemes** | `egowall` | 深链/小组件唤起 |
| **App 图标 / 启动图** | 老项目指向 `unpackage/res/icons/*`（打包产物） | 需重新上传 |

## 发版前必做

- [ ] `versionCode` 升到 **≥ 157**（否则无法覆盖老用户 156）
- [ ] 核对 Android 包名 / iOS bundleId 与老项目一致
- [ ] 广告 adpid 在 uni-app x（uni-ad）下真机验证填充

## 暂缓项（依赖未安装的 uts 插件）

- 微信登录/分享/支付 modules（`app-android`/`app-ios`）→ S6 阶段
- 华为支付（模块名已变，按 uni-app x 鸿蒙规范确认）
- 广告聚合 SDK（老 `sdkConfigs.ad` 是 5+ 时代配置，uni-app x 走 uni-ad，不照搬）
