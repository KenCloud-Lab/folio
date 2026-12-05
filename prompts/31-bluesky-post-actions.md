# FeedItem Interaction Bar：全面采用 Bluesky Post Actions

请基于当前 FeedItem 实现，全面重构底部操作栏。

本次要求严格参考用户提供的 Bluesky 截图，包括操作顺序、图标风格、布局比例、交互反馈、计数展示和 More 菜单。

不要继续使用之前的 Discussion / Save / Share / Read 四按钮方案。

## 一、整体设计

采用 Bluesky Post 底部六个操作的结构：

1. Reply / Discussion
2. Repost
3. Like
4. Bookmark
5. Share
6. More

布局顺序必须保持一致。

示意：

```text
┌──────────────────────────────────────────────────────┐
│                                                      │
│  ○ 114       ⇄ 2.9K       ♡ 9.1K       ♧    ↗    ... │
│                                                      │
└──────────────────────────────────────────────────────┘
```

操作栏位于 FeedItem 内容列的底部，不能横跨 Avatar Rail。

## 二、六个操作的具体行为

### 1. Reply / Discussion

图标：MessageCircle

功能：进入该 Repository 的讨论区域。

- 显示真实讨论数量。
- 点击打开仓库 Discussion 页面或现有讨论入口。
- 如果没有讨论数量，不显示 0。
- Hover 显示 Tooltip：Discuss。
- 已有讨论功能必须继续复用，不要重新实现一套讨论系统。

### 2. Repost

图标：Repeat2

功能：将当前 Repository Post 转发到用户自己的动态流。

- 用户可以将其他人的 Repository 推荐给自己的关注者。
- 支持取消转发。
- 显示真实转发数量。
- 已转发状态使用品牌主色或适度高亮。
- Hover 显示 Tooltip：Repost。
- 点击后提供符合产品现有交互的确认或分享反馈。

注意：Repost 不是普通的复制链接。它是平台内部的内容传播行为。

### 3. Like

图标：Heart

功能：表达对 Repository Post 的喜欢。

- 显示真实 Like 数量。
- 点击 Like / Unlike。
- 已点赞状态使用填充心形。
- 交互后及时更新状态。
- Hover 显示 Tooltip：Like。

Like 对象是这条 Repository Post，而不是直接给 GitHub Repository 增加 Star。

不要把 GitHub Stars 作为 Like 数量。

### 4. Bookmark

图标：Bookmark

功能：将 Repository 加入用户的阅读收藏列表。

- 点击后收藏。
- 再次点击取消收藏。
- 已收藏状态使用填充图标。
- Hover 显示 Tooltip：Save。
- 保留原有阅读列表逻辑。

### 5. Share

图标：Share

功能：分享当前 Repository Post。

- 优先使用系统原生分享能力（如果项目已经支持）。
- 同时提供 Copy Link。
- 分享链接应指向平台内的 Repository 页面。
- Hover 显示 Tooltip：Share。

注意：Share 和 Repost 必须是不同的功能。

### 6. More

图标：Ellipsis

点击后展示下拉菜单，视觉和交互参考 Bluesky 提供的 More 菜单。

建议菜单：

- Open repository
- Copy repository link
- View publisher
- Add to reading list / Remove from reading list
- Hide this post
- Mute publisher
- Report post

具体菜单项根据现有产品能力实现。

没有后端能力的操作，不要伪装成功。可以先实现已有功能，其他操作可以作为明确标注的待开发入口。

菜单需要支持：

- 合理的分组和分隔线
- Hover 状态
- 点击外部关闭
- Esc 关闭
- 移动端适配
- 键盘可访问性

## 三、视觉设计：严格参考 Bluesky

### 图标

- 使用统一的 Lucide 图标。
- 图标尺寸约 20–22px。
- 使用统一的 Stroke Width。
- 默认使用 Secondary Color。
- 不使用彩色实心按钮背景。
- 不使用圆形按钮底色。
- 不使用大尺寸文字按钮。

### 布局

- 六个操作分布在整个 Content Column 内。
- 保持相同的点击区域。
- 图标和数量水平排列。
- 没有数量的操作只展示图标。
- 不要为没有数量的操作预留数字占位。
- 桌面端和移动端保持一致的视觉结构。

### 交互状态

每个操作都要有完整状态：

- Default
- Hover
- Active
- Disabled
- Loading（需要异步操作时）

Like、Repost、Bookmark 的 Active 状态应具有明确但克制的视觉反馈。

数量变化需要即时反映操作结果，但必须遵循真实数据或明确的 Mock 数据。

## 四、计数显示

参考 Bluesky 的数字展示：

- 114
- 2.9K
- 9.1K

要求：

- 数量较小时展示完整数字。
- 大数字使用 K / M 简写。
- Tooltip 可以显示完整数字。
- 不要展示没有数据依据的计数。
- 不要把 GitHub Stars、Forks、Watchers 直接当作平台内 Like、Repost 或 Discussion 数量。

## 五、Repository 阅读入口

删除底部原有的 Read 操作。

Repository Preview Card 是主要阅读入口：

- 点击卡片打开 Repository。
- 标题本身是链接。
- Hover 时展示链接反馈。
- More 菜单中保留 Open repository。
- 不要让用户依赖底部某个不明确的图标才能进入仓库。

## 六、数据结构与业务逻辑

检查当前项目是否已有：

- discussion_count
- repost_count
- like_count
- is_liked
- is_reposted
- is_bookmarked
- share_url

优先复用现有字段。

如果目前全部使用 Mock 数据：

- 为六种操作提供合理的模拟状态。
- 不同 Repository 的数据应有所区别。
- 同一个用户重复点击不能重复增加计数。
- Like / Unlike、Repost / Undo Repost、Bookmark / Remove Bookmark 必须正确切换。
- Mock 数据与真实数据保持清晰边界。

不要为了展示交互而构造没有意义的数字。

## 七、More 菜单的视觉

参考用户提供的 Bluesky 截图：

- 白色背景。
- 细边框。
- 适度圆角。
- 轻量阴影。
- 菜单项高度约 44–48px。
- 左侧图标。
- 右侧文字。
- 分组之间使用细分隔线。
- Hover 使用浅灰背景。
- 不使用过多彩色图标。

## 八、验收

必须实际运行并检查：

1. 六个操作的顺序。
2. 六个操作的对齐和间距。
3. Like 状态切换。
4. Repost 状态切换。
5. Bookmark 状态切换。
6. Discussion 入口。
7. Share 和 Copy Link。
8. More 菜单的打开、关闭和菜单操作。
9. 不同计数的显示。
10. 桌面端与移动端效果。

最终效果应该让熟悉 Bluesky 的用户无需学习就能理解操作方式。

**核心要求：不是设计一个类似 Bluesky 的操作栏，而是直接采用 Bluesky 的 Post Interaction Model，并将它映射到 Repository Post。**

完成后添加新的提示词文件，并推送远程
