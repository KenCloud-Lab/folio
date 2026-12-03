# 3. Discover & Following：采用 Bluesky 式极简信息流

重新设计 Discover 和 Following 页面。

**核心参考：Bluesky Desktop 的 Discover / Following 信息流布局。**

当前设计存在明显问题：页面过于像传统内容商城或 Repository 目录。顶部有过多筛选、Topic Chips，每条 Repository 又展示了过多元数据和独立内容模块，导致信息密度过高、视觉不够轻盈。

我们需要彻底转向轻量、连续、以内容为中心的信息流。

## 3.1 整体布局

采用三列布局：

1. 左侧：Global Navigation。
2. 中间：Main Feed。
3. 右侧：Context Sidebar。

参考 Bluesky 的三列比例和信息层级，但不需要完全复制 Bluesky 的左侧导航。

如果现有产品已经采用顶部全局导航，也可以保留紧凑的顶部导航，不要为了模仿 Bluesky 而重复设置两套导航。

重点是保持中间 Feed 独立、清晰、连续。

### Main Feed

中间区域是页面的核心。

建议宽度约 600–680px。

不要让 Feed 横向过宽。

顶部只保留必要的 Feed 导航：

Discover：
- Recommended
- Popular
- Latest

Following：
- Following

可以根据产品实际需要增加 Recently Updated，但不要堆叠过多 Tab。

Discover 和 Following 必须使用相同的 Feed Item 组件和布局。

两者只改变内容来源和排序规则。

## 3.2 Repository Feed Item

每条 Repository 使用类似 Bluesky Post 的轻量信息流结构。

不要使用大型独立卡片。

每条内容之间使用细分割线。

建议布局：

第一行：

- Publisher Avatar
- Publisher Name
- Username
- Updated Time
- More 操作

第二行：

- Repository Name
- Repository Description

第三行：

- 一段简短的 README 摘要。
- 可以直接展示自然文本，不需要额外的引用卡片或灰色背景框。

第四行：

- 少量 Topics（最多 3 个）。
- Free / Paid 状态。
- Subscribe 或轻量阅读入口。

Repository Name 应该是最突出的内容标题。

用户点击 Repository Name 或正文区域即可进入 Repository 阅读页面。

不要让每个 Feed Item 都像一个电商商品卡片。

## 3.3 严格控制 Feed 信息量

默认不展示：

- Commit 数量
- Branch 数量
- 文件数量
- Git Hash
- 文件路径
- 复杂 Git 统计
- 订阅者数量
- 过多的更新时间信息
- 大型 Repository 封面图

这些信息对普通阅读者并不重要。

默认只回答四个问题：

1. 谁发布的？
2. 这个 Repository 是什么？
3. 最近有什么值得关注的内容？
4. 是否免费，订阅需要多少钱？

不要重复显示更新时间。

不要同时显示过多状态标签。

每条 Repository 应该像一条简洁的社交动态，而不是一张产品详情卡。

## 3.4 README 摘要

README 摘要是 Repository Feed 的重要差异化内容。

但必须轻量。

建议：

- 最多展示 2–3 行。
- 从 README 自动提取。
- 不需要额外的「摘自 README」标签。
- 不使用独立引用框。
- 不使用复杂边框或背景。
- 如果没有合适摘要，可以只显示 Repository Description。

摘要的作用是帮助用户判断是否值得阅读，而不是在 Feed 中展示完整 README。

## 3.5 右侧 Context Sidebar

右侧宽度约 260–300px。

采用 Bluesky 式轻量辅助栏。

内容建议：

1. Search
2. Trending Topics
3. Popular Publishers
4. Popular Repositories

所有模块使用简单文字列表。

不使用大型统计卡片。

不使用复杂图表。

不展示过多描述。

### Trending Topics

展示少量热门主题：

- Thinking
- Writing
- Research
- AI Engineering
- Knowledge Management

每项只展示 Topic 名称和可选的相关 Repository 数量。

### Popular Publishers

展示：

- Avatar
- Publisher Name
- Repository 数量或关注人数（选择一个有意义的指标）
- Follow 按钮

不要展示复杂的个人介绍卡片。

### Popular Repositories

使用简洁列表：

- Repository Name
- Publisher Name
- 可选订阅状态

不要展示封面图和大量元数据。

### Following 页面

Following 页面右侧不需要强行展示热门榜单。

可以展示：

- Suggested Publishers
- Suggested Repositories
- Trending Topics

如果没有足够有价值的信息，可以留白。

不要为了填满右侧而添加无意义模块。

## 3.6 页面顶部

Discover 页面不需要一个大型的「发现」标题区域。

不要同时展示：

- 大标题
- 页面说明
- 多组筛选
- 多行 Topic Chips
- 多个分类入口

将这些信息整合成轻量 Feed 导航。

Topic 筛选可以放在右侧 Trending Topics 中。

用户点击 Topic 后进入对应的主题 Feed。

免费 / 付费筛选放在轻量 Filter 菜单中，不要始终占据主 Feed 顶部。

## 3.7 Feed 视觉规范

严格参考 Bluesky：

- 白色或主题背景。
- 细分割线。
- 轻量文字。
- 小尺寸头像。
- 清晰的信息层级。
- 连续排列的 Feed。
- 不使用大型圆角卡片。
- 不使用大面积阴影。
- 不使用大面积渐变。
- 不使用图片瀑布流。
- 不为每条内容设置独立背景容器。

Feed Item 应该自然地融入页面，而不是像商品列表一样彼此分离。

## 3.8 Discover 和 Following 的差异

Discover：

- 推荐新 Repository。
- 发现不同 Publisher。
- 按 Popular、Latest 等方式浏览。
- 支持 Topic 发现。

Following：

- 展示用户关注的 Publisher 发布的 Repository 更新。
- 按更新时间排序。
- 更接近一个持续更新的订阅动态流。
- 不重复展示 Discover 的推荐内容。

注意：Following 不等于 Subscription Library。

Following 是关注创作者的动态流；Subscription Library 是用户已经付费订阅的 Repository 内容入口。

## 3.9 最终验收

请对照 Bluesky Desktop 的 Discover / Following 页面检查：

1. 中间是否只有一个清晰的 Feed？
2. Feed 是否连续、轻量？
3. 每条 Repository 是否足够简洁？
4. 是否去掉了过多的 Git 元数据？
5. 是否去掉了多余的 Topic Chips？
6. 是否去掉了商品卡片式设计？
7. 右侧是否只是轻量辅助信息？
8. 是否让用户自然地从一个 Repository 浏览到下一个？
9. Discover 是否更像一个内容社区，而不是 Repository 商品目录？
10. Following 是否更像一个持续更新的动态流？

**最终目标：Bluesky 的信息流体验，但每条动态代表一个持续更新的 Repository。**

让用户像刷动态一样发现知识仓库，而不是像逛商品目录一样挑选仓库。

完成后添加新的提示词文件，并推送远程
