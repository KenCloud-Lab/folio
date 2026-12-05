# FeedItem 第二轮重构：Repository Preview Card 与明确的仓库入口

在当前 Bluesky 风格 FeedItem 的基础上继续重构。

本次解决两个核心问题：

1. 用户无法直观判断在哪里点击进入 Repository。
2. Feed 缺少类似 X/Twitter 分享 GitHub 项目时的图片缩略图和链接预览卡片。

目标：让每一条 Repository Feed 都成为一条具有明确阅读入口的社交动态。视觉参考 Bluesky 的 Post + X/Twitter 的 Website Preview Card。

## 一、重新定义 FeedItem 的内容结构

当前 FeedItem 只展示：

- Publisher
- Repository Title
- Description
- Activity
- Topics
- Action Bar

需要增加一个独立的 Repository Preview Card。

最终结构调整为：

1. Publisher Header
2. 可选的分享文字（如果发布者有独立的分享内容）
3. Repository Preview Card
4. Repository Activity（有数据时展示）
5. Topics
6. Action Bar

重要：

Repository Title、Description、Preview Card 不能重复展示相同内容。

Repository Preview Card 是仓库本身的视觉入口，不是普通装饰图片。

如果当前数据中没有独立的分享文字，不要人为增加一段分享文案。

## 二、明确仓库入口：整张 Preview Card 都可以点击

这是本次最重要的交互要求。

### 1. 整张卡片可点击

用户点击 Repository Preview Card 的任何非交互区域，都应该进入对应 Repository 的详情 / 阅读页面。

包括：

- 图片区域
- Repository Title
- Description
- Repository URL / Slug
- 卡片空白区域

使用现有项目的路由逻辑。

如果项目原本使用新标签打开仓库，则继续沿用。

### 2. 标题也必须是明确的链接

在卡片内部：

- Repository Title 使用明确的链接样式。
- Hover 时颜色变化。
- 鼠标指针显示 pointer。
- 可以显示小型 External Link 图标。
- 不要只依赖用户猜测图片可以点击。

### 3. 底部 Read 操作必须有明确语义

当前底部只有一个书本图标，用户无法判断它的用途。

调整为：

- 使用 BookOpen 图标。
- 在桌面端 Hover 时展示 Tooltip：Open repository。
- 在移动端提供可访问的操作说明。
- 如果空间允许，显示 `Read` 文字。
- 点击后进入 Repository 阅读页面。

不要让用户误以为这是阅读列表或书签功能。

### 4. 交互区域隔离

整张 Preview Card 可点击，但不能影响：

- Publisher 菜单
- Save
- Share
- Discussion
- Topics

确保内部交互不会触发卡片的重复跳转。

正确处理语义化链接和事件冒泡，不要用一个覆盖全卡片的透明链接遮挡内部操作。

## 三、Repository Preview Card：参考 X/Twitter Website Card

目前 Feed 没有项目缩略图，需要增加真正的 Repository Preview Card。

参考 X/Twitter 分享 GitHub Repository 时的视觉体验：

- 上方是一张有辨识度的项目封面图。
- 下方是标题和简短描述。
- 展示仓库来源或 URL。
- 整张卡片可以点击。

### 1. 卡片结构

```text
┌────────────────────────────────────────────┐
│                                            │
│                                            │
│             Repository Cover               │
│                                            │
│                                            │
├────────────────────────────────────────────┤
│ Repository Title                           │
│ Brief repository description...            │
│ github.com / owner / repository             │
└────────────────────────────────────────────┘
```

### 2. 图片比例与尺寸

- 默认采用 1.91:1 的横向比例，参考 X 的 Large Image Card。
- 图片宽度 100%。
- 不要再使用当前那种大面积灰色背景。
- 不要强制把所有图片裁切成 3:1。
- 使用 object-fit: cover。
- 图片圆角与卡片圆角保持一致。
- 图片必须清晰，避免内容被缩放到中央的小区域。

### 3. 图片来源优先级

按以下优先级选择：

1. Repository 专门配置的 Social Preview / Cover Image。
2. GitHub Repository 的 Social Preview Image。
3. README 中第一张真正有内容价值的图片。
4. 根据仓库名称、Topics 和类型生成的品牌化默认封面。

不要使用：

- Shields / Badges
- GitHub Stats
- 小尺寸 Logo
- 透明图标
- 贡献指南截图
- 无意义的装饰图片

不要因为 README 第一张图片是 Badge，就把它当成仓库封面。

### 4. 无图片时的默认封面

这次希望每个 Repository Preview Card 都有稳定的视觉缩略图。

如果没有合适的真实图片，使用本地生成的品牌化默认封面：

- 根据仓库名称生成视觉标题。
- 根据 Topics 选择辅助视觉元素。
- 根据 Repository 类型区分视觉风格。
- 使用产品现有品牌配色。
- 保持克制、现代、编辑出版物式的视觉设计。

默认封面不能只是一个灰色空白块，也不能用同一张通用图片重复填充所有仓库。

默认封面应该有一定的视觉差异，但保持统一的设计语言。

## 四、卡片下方的信息

图片下方展示：

- Repository Title
- Description
- Repository Source

例如：

Build Your Own X

Master programming by recreating your favorite technologies from scratch.

github.com / codecrafters-io / build-your-own-x

要求：

- 标题 15–16px，Semibold。
- 描述 13–14px，Secondary Color。
- 描述最多 2 行。
- Repository Source 11–12px，辅助文字。
- 不要显示冗余的 GitHub Stars 或虚构订阅人数。
- 如果卡片上方已经有标题和描述，不要再次重复显示。

卡片使用细边框和适度圆角，参考 X 的外链预览卡片，不要使用厚重阴影或独立 Dashboard 风格。

## 五、Repository Activity 的位置

Activity 应放在 Repository Preview Card 之后。

例如：

◷ Updated 2 days ago

Move freeCodeCamp's Python data science video to the course list

Updated documentation · 2 files changed

要求：

- 保持轻量。
- 不要与 Preview Card 混合成管理后台信息面板。
- 仅展示真实数据。
- 无 Activity 时自动隐藏。

## 六、Topics 和价格

Topics 放在 Activity 后面：

#Learning  #Engineering

价格或免费状态放在 Topics 同一行右侧。

要求：

- Free / Paid 继续保留。
- 不使用明显的 Badge。
- 不使用彩色实心背景。
- 不要增加多余的业务字段。

## 七、Action Bar

保留当前四个操作入口：

1. Discussion
2. Save
3. Share
4. Read

要求：

- 图标风格统一。
- 图标尺寸 16–18px。
- 操作区域平均分布。
- 使用低对比度的辅助颜色。
- Hover 时显示操作名称 Tooltip。
- Read 必须明确表示打开 Repository。
- 不要让用户仅凭一个不明确的书本图标猜测功能。

如果 Discussion 有真实数量，可以显示数量；没有则不显示虚构数字。

## 八、FeedItem 最终视觉结构

最终应该是：

```text
[Avatar]  Publisher Name · Username · Time      [...]

          ┌──────────────────────────────────┐
          │ Repository Cover Image           │
          │                                  │
          ├──────────────────────────────────┤
          │ Repository Title                 │
          │ Description                      │
          │ github.com / owner / repo        │
          └──────────────────────────────────┘

          ◷ Updated 2 hours ago
          Added a new chapter...

          #Topic1  #Topic2                    Free

          Discussion      Save      Share     Read
```

注意：

如果发布者有独立分享文字，可以放在卡片前面。

如果没有独立分享文字，直接展示 Repository Preview Card。

不要为了填充空间而重复显示 Repository Title 和 Description。

## 九、数据要求

检查当前数据结构，优先复用：

- repository.name
- repository.full_name
- repository.description
- repository.html_url
- repository.homepage
- repository.topics
- repository.social_preview_image
- repository.readme_images
- repository.updated_at
- repository.latest_commit

如果缺少 Social Preview 字段，可以扩展当前 Mock 数据。

对于真实 GitHub Repository，优先使用 GitHub 的 Social Preview 图片或 README 中经过筛选的有效图片。

不要把头像当成 Repository Cover。

不要把 GitHub Stars 当作订阅人数。

所有图片必须具备加载失败处理机制。

## 十、验收要求

必须实际运行项目并检查截图。

至少验证：

1. 有 GitHub Social Preview Image 的仓库。
2. 没有 Social Preview Image，但 README 有有效图片的仓库。
3. 完全没有图片的仓库。
4. 有 Activity 的仓库。
5. 没有 Activity 的仓库。
6. Free Repository。
7. Paid Repository。
8. 卡片点击能正确进入仓库。
9. 标题链接能正确进入仓库。
10. Save、Share、Discussion 不会触发卡片跳转。
11. Read 图标具有明确的 Tooltip 和操作语义。
12. 桌面端与移动端都正常。

最终目标：

Feed 的整体视觉继续遵循 Bluesky 的社交信息流布局。

Repository Preview Card 则采用 X/Twitter 的大图外链预览方式。

让用户在浏览 Feed 时，能够快速理解仓库内容、识别项目、看到项目封面，并明确知道点击哪里可以进入仓库。

不要只修改颜色和 CSS。需要同时检查组件结构、点击区域、图片数据和交互逻辑。

完成后添加新的提示词文件，并推送远程
