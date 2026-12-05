# Feed 重构：严格采用 Bluesky 的信息流视觉与布局范式

## 1. 重构目标

当前 Discover / Following 页面虽然已经具备社交信息流的内容，但 FeedItem 仍然呈现为传统的 Repository Card：

- 头像和作者信息独立占据顶部一行
- 仓库标题像网页详情页标题
- 描述和 README 摘要堆叠展示
- 更新时间、Commit、仓库路径分别占据不同区域
- 图片使用独立的大尺寸卡片
- 底部是 Free、Saved、Share、Read 等资源操作

本次要求彻底重构。

**严格参考 Bluesky Web / App 的 Post 信息流布局、视觉比例、字体层级、头像位置、正文排版、媒体展示和操作栏。**

不要设计成 GitHub Repository Card。
不要设计成传统博客文章列表。
不要设计成 SaaS Dashboard。
不要保留目前的卡片式信息组织方式。

目标是让用户第一眼感受到 Bluesky 式的社交时间线，只是在动态内容中展示一个 Repository。

## 2. 先研究 Bluesky 的视觉结构

在修改代码前，先检查 Bluesky 当前的 Web 信息流界面，重点研究：

1. Post 的整体 DOM / 组件层级
2. 左侧头像轨道与右侧内容列的布局关系
3. 作者名称、用户名、时间的排列方式
4. 正文的字号、行高、字重和段落间距
5. 图片、视频等媒体在正文中的展示方式
6. Post 之间的分隔线、留白和垂直节奏
7. 底部操作栏的图标尺寸、间距和对齐方式
8. 桌面端与移动端的布局变化

以 Bluesky 的真实界面为主要视觉参照，不要凭印象设计一个类似社交媒体的页面。

如果无法访问 Bluesky，则以其典型 Post 布局为准确参考，不要自行发明新的卡片结构。

## 3. 整体布局：Avatar Rail + Content Column

这是本次重构最重要的要求。

每条 FeedItem 必须采用左右两栏结构：

```text
┌──────────────────────────────────────────────┐
│                                              │
│  [Avatar]  Display Name  @username · 2h   ...│
│            Repository Title                  │
│            Repository description...         │
│            Latest update information...      │
│                                              │
│            [Optional Media]                  │
│                                              │
│            [Interaction Action Bar]          │
│                                              │
├──────────────────────────────────────────────┤
│                                              │
│  [Avatar]  Display Name  @username · 1d   ...│
│            Repository Title                  │
│            Repository description...         │
│                                              │
└──────────────────────────────────────────────┘
```

注意：

- Avatar 必须固定在左侧。
- 右侧所有内容必须从同一条垂直线开始。
- 作者信息、标题、描述、动态、图片、操作栏必须属于同一个 Content Column。
- 头像不能单独占据顶部一行。
- 标题不能重新从整个 Feed 的左边缘开始。
- 不允许出现目前截图中头像一行、标题另起一行的布局。

### 建议尺寸

桌面端：

- Avatar Rail：44px
- Avatar：40px
- Avatar 与内容列间距：12px
- FeedItem 水平 Padding：16px
- FeedItem 垂直 Padding：12px
- 内容列：占据剩余宽度
- Feed 内容区域建议最大宽度：680px 左右

以上尺寸是初始参考值，应根据 Bluesky 实际视觉比例进行微调。

不要让 FeedItem 内部内容无限延伸到屏幕边缘。

## 4. 作者信息：严格采用 Bluesky 风格

作者信息必须位于 Content Column 顶部，与头像水平对齐。

展示：

- Display Name
- @username
- 相对时间
- More（...）菜单

视觉规则：

- Display Name：14px，Semibold
- Username：13px，Secondary Color
- Time：13px，Secondary Color
- 各元素在同一行排列。
- 名称、用户名、时间之间使用适当的间距。
- 如果 Display Name 和 Username 相同，只展示一次。
- More 菜单放在内容列最右侧。
- 作者信息不要独立占据过大的高度。

示意：

EbookFoundation  @EbookFoundation · 2d        ...

不要展示过大的头像或作者名称。

## 5. Repository Title：从独立标题变为动态正文的一部分

当前仓库标题使用了接近网页 H1 的样式，过于突出。

调整为 Bluesky 正文中的标题式表达：

- 字号：16px 左右
- 字重：600
- 行高：1.35–1.45
- 与作者信息间距：4–6px
- 与描述之间间距：4px

标题可以独占一行，但不应该像一个网页详情页的大标题。

例如：

Free Programming Books

Learn how to design large-scale systems. Prep for the system design interview. Includes Anki flashcards.

标题必须保持清晰，但不能压过整个 Post 的视觉层级。

如果存在独立的仓库 slug，可以作为辅助信息展示，不要默认与标题争夺注意力。

## 6. Description：正文优先

仓库描述应该成为 FeedItem 的主要正文。

视觉要求：

- 字号：15px
- 行高：1.4–1.5
- 使用正常正文颜色
- 不要使用过大的字体
- 不要强制添加过多空白
- 默认最多展示 3–4 行，超出后可以截断
- 不要与 README Preview 重复展示相同内容

如果 README 中没有比 Description 更有价值的内容，则只展示 Description。

不要为了展示 README 而重复展示 README 的第一段。

## 7. Repository Activity：融入正文，而不是独立的信息面板

最近动态是仓库订阅产品的重要差异，但它必须自然地融入 Bluesky Post。

不要再采用目前这种布局：

Updated 2 days ago                         owner/repo

Move freeCodeCamp's Python data science video to the course list

Updated documentation   2 files changed

这看起来像 Git 管理后台。

改成紧凑的动态信息：

◷ Updated 2 days ago

Move freeCodeCamp's Python data science video to the course list

Updated documentation · 2 files changed

要求：

1. 更新时间使用小字号辅助文字。
2. Commit Message 使用正常正文样式。
3. 更新类型和文件数量使用更浅的辅助文字。
4. 仓库路径不需要每条动态都展示，可以放在仓库详情页。
5. 不要将更新时间和仓库路径左右分栏。
6. 不要增加独立的灰色信息面板。
7. 没有真实动态数据时，隐藏该区域。
8. 不要重复展示同一时间信息。

Activity 应该让用户理解仓库发生了什么，而不是让用户阅读 Git 元数据。

## 8. 图片：作为 Post Media 展示

当前图片存在明显问题：

- 强制展示图片
- 使用固定 3:1 比例
- 图片被放入大面积灰色背景容器
- 内容图被缩小到容器中央
- Logo、徽章、统计图等低价值图片也被展示

全部调整。

严格参考 Bluesky 的媒体展示方式：

1. 图片属于 Content Column，不跨越 Avatar Rail。
2. 图片宽度 100%，不能超出内容列。
3. 使用图片原始比例或合理的自适应比例。
4. 不要强制所有图片使用 3:1。
5. 不要添加大面积灰色背景。
6. 不要为图片添加多余的卡片边框。
7. 使用适度圆角，参考 Bluesky 的媒体圆角。
8. 图片高度应合理，过长时允许限制最大高度。
9. 保留图片点击查看大图的能力。
10. 图片必须懒加载。

图片选择优先级：

- README 中有价值的内容图片
- 仓库专门配置的 Cover Image
- 其他有实际信息价值的媒体

跳过：

- Shields / Badges
- Logo
- GitHub Stats
- 装饰性 Banner
- 透明背景的小图标
- 无实际内容的图片

如果没有有价值的图片，直接不显示图片。

**没有图片的 Post 应该与 Bluesky 中纯文本 Post 一样自然，而不是留下一个空白媒体容器。**

## 9. Topics：作为正文后的轻量标签

Topics 不应该占据独立的卡片区域。

参考 Bluesky 的 Hashtag 展示：

#Books  #Learning

要求：

- 只显示 1–2 个最相关的 Topic。
- 使用 13px 左右的辅助文字。
- 不要使用彩色 Badge。
- 不要使用实心背景。
- 不要强制每个仓库都有 3 个 Topic。
- 点击 Topic 可以筛选 Feed。

Topics 应该自然地出现在正文与操作栏之间。

## 10. 操作栏：采用 Bluesky 的 Action Bar

当前 Footer：

Free   Saved   Share   Read

需要重新设计。

参考 Bluesky Post 底部操作栏的排列方式和视觉比例。

建议操作：

- Reply / Discussion：讨论数量或讨论入口
- Save：保存到阅读列表
- Share：分享
- Read：打开 Repository

订阅状态和价格信息需要保留，但不能让它们成为操作栏的主要视觉元素。

建议：

- Free / Paid 作为非常轻量的辅助信息。
- 已订阅状态以简洁文字体现。
- Read 是主要阅读入口，但不要设计成大按钮。
- 图标使用统一的 Lucide 图标。
- 图标尺寸约 16px。
- 操作项之间保持均匀分布。
- 文字与图标对齐。
- 使用次级颜色。
- Hover 时才增强视觉反馈。
- 不要使用大面积按钮背景。

如果当前产品没有真实的讨论数量，不要显示虚构的数字。

操作栏应位于 Content Column 内，而不是横跨整个 FeedItem。

## 11. FeedItem 的最终内容层级

统一为：

```text
Avatar Rail                  Content Column

[Avatar]                     Author · Username · Time       [...]
                             
                             Repository Title

                             Repository Description

                             Repository Activity
                             Commit Message
                             Update Metadata

                             Optional Media

                             Topics

                             Action Bar
```

注意：

- 不是每个字段都必须展示。
- 不要为了展示所有字段而增加 FeedItem 高度。
- 如果没有 Description、Activity、Media 或 Topics，就自然隐藏。
- 整体应当像一条完整的社交动态，而不是一张字段齐全的资源卡片。

## 12. Post 之间的分隔

严格参考 Bluesky 的时间线：

- 不使用卡片背景。
- 不使用阴影。
- 不使用独立圆角容器。
- 使用极浅的 1px 分隔线。
- 分隔线贯穿 Feed 内容区域。
- 每条 Post 保持紧凑的垂直间距。
- Hover 时可以有极轻微的背景变化，但默认保持纯净。

Feed 必须呈现为连续的时间线，而不是多张独立卡片。

## 13. 页面整体宽度

检查当前三栏布局。

当前 FeedItem 内容过于宽泛，导致文字、时间、仓库路径被拉到屏幕两侧。

建议：

- 左侧导航维持原有宽度。
- 中间 Feed 采用约 640–680px 的内容宽度。
- 右侧 Context Sidebar 维持原有结构。
- Feed 居中或按照 Bluesky 的布局方式自然对齐。
- 不要让 Feed 内容列随着屏幕宽度无限增长。

如果现有三栏布局需要调整，优先保证中间 Feed 的阅读体验。

## 14. 移动端

移动端必须采用相同的 Avatar Rail + Content Column 结构。

- Avatar 约 40px。
- 内容列占据剩余空间。
- 不能让头像独占一行。
- 图片适应内容列宽度。
- 操作栏在内容列内排列。
- 不允许横向溢出。
- 隐藏右侧 Sidebar。
- 顶部导航保持现有 Discover / Following 逻辑。

移动端尤其要接近 Bluesky 原生 App 的 Post 密度和阅读体验。

## 15. 代码实施要求

重点检查：

- `src/components/FeedItem.tsx`
- `src/design-v3.css`
- Discover 页面组件
- Following 页面组件
- 全局布局和主题系统

实施要求：

1. 重新组织 FeedItem 的 JSX 结构，而不是只修改 CSS。
2. 抽离 Avatar、AuthorMeta、PostContent、RepositoryActivity、PostMedia、PostActions 等必要组件。
3. 尽可能复用现有数据结构和交互逻辑。
4. 保留现有路由、订阅、保存、分享和阅读功能。
5. 不要破坏已有 i18n。
6. 支持现有主题系统。
7. 不要引入新的 UI 框架。
8. 不要为了视觉重构而修改后端业务逻辑。
9. 删除不再使用的旧 FeedItem 样式，避免新旧 CSS 冲突。

## 16. 验收要求：必须实际对比截图

完成后必须启动项目并检查真实页面，不接受只修改代码、不检查效果。

至少检查：

1. 桌面端 Discover。
2. 桌面端 Following。
3. 移动端 Feed。
4. 有图片的 Repository。
5. 没有图片的 Repository。
6. 有 Commit Activity 的 Repository。
7. 没有 Activity 的 Repository。
8. 免费和付费 Repository。
9. 已订阅和未订阅 Repository。

最终验收标准：

- 第一眼必须明显接近 Bluesky 的 Post 信息流。
- 头像必须位于左侧，形成连续的 Avatar Rail。
- 作者信息和所有正文必须位于同一内容列。
- 标题不再像网页 H1。
- 图片不再像独立的灰色卡片。
- 更新时间和 Commit 不再像管理后台信息。
- 底部操作栏必须具有 Bluesky 式的轻量感。
- FeedItem 整体高度明显降低。
- 内容密度和阅读节奏接近 Bluesky。

**重要：不要保留旧设计的布局结构。不要以“在现有卡片上优化”为目标。请将现有 Repository FeedItem 重新实现为 Bluesky 风格的 Repository Post。**

完成后提供修改文件列表，并展示重构前后的实际截图供 Review。

完成后添加新的提示词文件，并推送远程
