# Critical UI Refactoring: Rebuild Discover & Following Layout

本次任务不是视觉微调，而是对 Discover 和 Following 页面进行一次完整的布局结构重构。

**必须以附件中的 Bluesky Desktop 截图（图一）作为布局基准。当前 Folio 页面（图二）的整体布局必须被替换。**

不要在现有页面基础上继续调整字体、颜色、卡片、间距。

不要保留当前顶部导航 + 主内容 + 右侧栏的布局。

不要只修改 Feed Item 的样式。

必须重构页面的整体 Layout、Navigation 和 Feed Container。

## 1. 必须实现真正的三列布局

Desktop 页面采用 Bluesky Desktop 风格的三列结构。

```text
┌─────────────────────┬────────────────────────────────┬──────────────────────┐
│                     │                                │                      │
│   LEFT SIDEBAR      │        CENTER FEED              │   RIGHT SIDEBAR      │
│                     │                                │                      │
│   Logo              │   Discover / Following          │   Search             │
│                     │                                │                      │
│   Discover          │   Feed Tabs                     │   Trending Topics    │
│   Following         │   ─────────────────────────     │                      │
│   Search            │                                │   Popular Publishers │
│   Subscriptions     │   Repository Feed Item          │                      │
│                     │   ─────────────────────────     │   Popular Repos      │
│   ─────────────     │                                │                      │
│                     │   Repository Feed Item          │                      │
│   Creator Studio    │   ─────────────────────────     │                      │
│   Profile           │                                │                      │
│   Settings          │   Repository Feed Item          │                      │
│                     │   ─────────────────────────     │                      │
│   Avatar            │                                │                      │
│                     │                                │                      │
└─────────────────────┴────────────────────────────────┴──────────────────────┘
```

这是硬性布局要求，不是可选建议。

## 2. 三列尺寸和定位

以 1440px 及以上 Desktop 屏幕为主要目标。

### 第一列：Left Sidebar

宽度：约 250–260px。

要求：

- 固定在页面左侧。
- 高度 100vh。
- 独立于中间 Feed。
- 右侧有一条细分割线。
- 内容垂直排列。
- Logo 位于顶部。
- 导航项目采用图标 + 文字。
- 当前页面具有明显但克制的选中状态。
- 页面底部放置 Profile / Settings / Avatar 等入口。
- 不使用顶部横向导航。

导航项目：

- Discover
- Following
- Search
- Subscriptions

分隔后：

- Creator Studio
- Profile
- Settings

提供清晰的 New Repository / Publish 操作入口，但不要让按钮过度突出。

左侧导航的布局和交互应当接近 Bluesky Desktop。

### 第二列：Center Feed

宽度：约 600–620px。

这是整个页面的核心。

要求：

- 独立的纵向内容区域。
- 不要横向占满整个浏览器。
- 顶部可以有 Discover / Following Tab。
- Tab 使用顶部细分割线和下划线选中状态。
- Feed 连续向下排列。
- 每条内容之间使用细分割线。
- 不使用大型卡片。
- 不使用瀑布流。
- 不使用两列 Repository 卡片。
- 不使用横向排列的 Repository Gallery。

Feed Item 的结构：

1. Publisher Avatar、Name、Username、Updated Time。
2. Repository Name。
3. Repository Description。
4. README 摘要（可选）。
5. Topics、Free / Paid 状态及轻量操作。

内容宽度和排列方式应当接近 Bluesky Post，而不是当前图二的宽幅 Repository 展示卡片。

中间 Feed 必须成为页面最主要的视觉区域。

### 第三列：Right Sidebar

宽度：约 340–380px。

要求：

- 独立纵向区域。
- 与中间 Feed 之间留出适当间距。
- 顶部提供 Search。
- 下方依次展示：
  - Trending Topics
  - Popular Publishers
  - Popular Repositories
- 使用简单文字列表。
- 不使用大型卡片。
- 不使用复杂统计图表。
- 不使用过多背景和边框。

右侧内容应当像 Bluesky 一样轻量，作为 Feed 的辅助信息，而不是第二个主内容区域。

## 3. 彻底移除现有顶部导航

这是本次最重要的改动。

当前图二顶部的以下内容全部移除：

- 顶部 Logo
- 发现
- 关注动态
- 搜索
- 订阅库
- 创作者工作室
- 语言切换
- 主题切换
- 通知
- Avatar

这些入口必须重新组织到左侧导航栏或适当的全局操作区域。

不要保留顶部横向导航。

不要同时出现顶部导航和左侧导航。

不要通过 CSS 将顶部导航隐藏但仍保留其占位空间。

必须真正修改页面布局组件。

## 4. 彻底移除当前 Discover 页面顶部的大型内容区域

当前图二的以下元素不再使用原来的布局：

- 大标题「发现」
- 页面描述
- 全部 / 免费 / 付费筛选栏
- 多行 Topic Chips
- 大型顶部留白

将 Discover 标题和 Feed Tab 整合到中间 Feed 顶部。

不要在 Feed 上方额外增加一个大型页面介绍区。

Topic 发现功能移动到右侧 Sidebar。

Free / Paid 筛选放入轻量 Filter 操作中。

## 5. Feed Item 必须采用 Bluesky 式连续信息流

彻底取消当前的宽幅 Repository 卡片设计。

不要为每个 Repository 添加独立的大型卡片背景。

不要使用左右分栏的图文卡片。

不要为 README 摘要单独增加一个引用框。

不要让 Repository 封面图成为每条动态的固定元素。

使用统一的 Feed Item：

```text
┌────────────────────────────────────────┐
│                                        │
│  [Avatar] Publisher Name · 19h         │
│                                        │
│  The Art of Thinking                   │
│  A living book about attention...      │
│                                        │
│  README excerpt, if useful...          │
│                                        │
│  Thinking  Writing  Paid               │
│                                        │
├────────────────────────────────────────┤
│                                        │
│  [Avatar] Another Publisher · 1d       │
│                                        │
│  Open Source Data Toolkit              │
│  Small, composable tools for...        │
│                                        │
│  Open Source  Data Quality  Free       │
│                                        │
└────────────────────────────────────────┘
```

每个 Feed Item 应当自然地融入连续信息流。

## 6. Discover 和 Following 页面

两个页面必须共用相同的三列 Layout。

Discover：

- 推荐 Repository。
- Popular。
- Latest。
- 新的 Publisher。
- 通过 Topic 发现内容。

Following：

- 用户关注的 Publisher 的 Repository 更新。
- 按更新时间排序。
- 展示持续更新的内容动态。

切换 Discover / Following 时：

- 只替换中间 Feed 内容和选中 Tab。
- 左侧导航保持不变。
- 右侧 Sidebar 保持基本结构。
- 不改变三列布局。

## 7. Desktop 响应式规则

在 1440px 及以上屏幕：

必须完整展示三列。

建议：

- 左侧 250–260px。
- 中间 600–620px。
- 右侧 340–380px。
- 其余空间用于合理间距和外边距。

在较小的 Laptop 屏幕：

- 左侧导航可以收窄为图标导航。
- 中间 Feed 保持可读宽度。
- 右侧 Sidebar 可以隐藏。

在 Mobile：

- 左侧导航转换为移动端导航。
- 中间 Feed 占据主体。
- 右侧 Sidebar 隐藏，搜索和主题入口通过按钮打开。

## 8. 实现要求

不要只修改 CSS 样式。

请检查当前项目的页面组件、Layout 组件、Navigation 组件和 Feed Container。

完成以下工作：

1. 移除当前顶部横向导航 Layout。
2. 新建独立的 Left Sidebar。
3. 新建独立的 Center Feed Container。
4. 新建独立的 Right Sidebar。
5. 重新组织 Discover 和 Following 的页面组件。
6. 移除旧版大标题、筛选区和 Topic Chips 区域。
7. 移除旧版宽幅 Repository 卡片。
8. 确保 Discover 和 Following 共用新 Layout。
9. 保留原有数据和业务逻辑，不要因为重构布局而删除功能。
10. 检查 Desktop、Laptop、Mobile 的响应式表现。

不要新建一个与旧页面并存的替代页面。

必须直接重构现有 Discover 和 Following 页面。

## 9. 验收标准

本次任务只有在以下条件全部满足时才算完成：

- [ ] 页面左侧出现独立的纵向导航栏。
- [ ] 页面顶部不再有横向全局导航。
- [ ] 页面中间出现固定宽度的 Feed。
- [ ] 页面右侧出现独立的 Sidebar。
- [ ] 三列同时存在于 Desktop 页面。
- [ ] Feed 不再是宽幅 Repository 卡片列表。
- [ ] Discover 和 Following 共用三列布局。
- [ ] 顶部不再出现大面积标题、筛选和 Topic Chips 区域。
- [ ] 页面整体结构与 Bluesky Desktop 图一一致。
- [ ] 原有功能和数据没有丢失。

**不要把这项任务理解为「让图二更像 Bluesky」。我们要求的是把图二的页面布局重构成图一的三列结构。**

视觉风格可以保留 Folio 自身的品牌特点，但页面的空间结构、导航组织和信息流形式必须遵循图一。

完成后添加新的提示词文件，并推送远程
