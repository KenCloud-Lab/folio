# UI Design Refinement: Geek-oriented Repository Subscription Platform

## 1. Design Direction

重新调整当前产品的整体视觉设计。

当前设计过于接近 Substack、小红书等内容消费平台，装饰性较强，商业化 Dashboard 感明显。

希望转向更加克制、极客、专业、轻量的设计方向。

参考三个产品：

1. **Bluesky**：发现页面、信息流、内容卡片、用户头像、互动信息的布局方式。
2. **GitHub**：Repository 信息、Branch、Commit、File Tree、技术信息的表达方式。
3. **Modern Developer Documentation**：README 阅读、右侧目录、代码块、Markdown 排版和文档导航。

最终风格：

- Geek-oriented
- Minimal
- Technical
- Information-dense but readable
- Content-first
- Functional
- Quiet and precise

不要直接复制上述产品的 UI，而是提取它们的设计特点，形成统一的视觉系统。

产品本质仍然是 Repository Subscription Platform。

不要引入 Blog、Article、Newsletter 等新的内容对象。

Repository 是唯一的订阅对象。

---

# 2. Global Visual Language

## 2.1 整体风格

减少商业 SaaS 风格的装饰。

避免：

- 大面积渐变。
- 过多圆角卡片。
- 大面积阴影。
- 玻璃拟态。
- 花哨的封面卡片。
- 巨大的营销标题。
- 过度强调 Subscriber Count。
- 过多彩色 Badge。
- 小红书式图片瀑布流。
- 过度商业化的 Dashboard 卡片。

采用：

- 简洁的页面背景。
- 细边框。
- 轻量分割线。
- 紧凑的导航。
- 小尺寸图标。
- 清晰的文字层级。
- 适度的信息密度。
- 少量、克制的强调色。

整体视觉更接近 GitHub、Bluesky、Linear、VitePress 的结合。

## 2.2 颜色

以中性色为主。

Light Theme：

- 页面背景：白色或极浅灰色。
- 内容背景：白色。
- 次级背景：浅灰色。
- 分割线：低对比度灰色。
- 主文字：深灰接近黑色。
- 次级文字：中灰色。
- Accent：克制的蓝色。

Dark Theme：

- 页面背景：深色。
- 内容背景：稍亮的深灰。
- 边框：低对比度灰色。
- 主文字：浅灰白色。
- 次级文字：灰色。
- Accent：适度明亮的蓝色。

Free / Paid 状态：

- Free：低饱和绿色。
- Paid：低饱和橙色或中性色。
- Locked：灰色锁图标。

不要让每种状态都使用鲜艳的彩色 Badge。

## 2.3 字体

使用现代系统字体。

建议：

- UI：Inter 或系统无衬线字体。
- Markdown 正文：系统无衬线字体。
- Code：JetBrains Mono 或系统等宽字体。
- Commit Hash：等宽字体。
- 文件路径：等宽字体。

标题不要过大。

Repository 名称、Branch、Commit Hash 等技术信息要具有清晰的技术产品特征。

## 2.4 图标

全站统一使用 Phosphor Icons。

优先 Regular 风格。

技术对象使用具有明确含义的图标：

- Repository：GitBranch 或 GitFork 语义图标。
- Commit：GitCommit。
- Branch：GitBranch。
- File：FileCode。
- Folder：Folder。
- Search：MagnifyingGlass。
- Subscribe：Bell 或 Plus。
- Locked：Lock。
- Free：Unlock。

不要使用 Emoji。

---

# 3. Application Layout

采用统一的应用导航框架。

桌面端：

顶部导航：

- Logo
- Discover
- Following
- Search
- Subscriptions
- Creator Studio
- User Avatar

顶部导航高度控制在 56–64px。

不要设计成传统大型 SaaS 的侧边栏后台。

Reader Space 以顶部导航为主。

Creator Studio 可以保留独立的轻量侧边导航。

内容区域使用合理的最大宽度。

页面不要过度铺满屏幕。

---

# 4. Discover Page：参考 Bluesky

这是整个产品的发现入口。

参考 Bluesky 的 Feed，而不是小红书。

## 4.1 布局

采用两栏布局：

左侧主 Feed：

- Feed Header
- Topic Filters
- Repository Feed

右侧辅助栏：

- Trending Topics
- Popular Publishers
- Popular Repositories
- Recently Updated

主 Feed 占据页面主要宽度。

右侧 Sidebar 宽度约 280–320px。

不要采用图片瀑布流。

## 4.2 Feed Header

标题：

Discover

副标题：

Explore repositories worth subscribing to.

顶部提供 Feed 分类：

- Recommended
- Popular
- Latest
- Recently Updated

Topic 使用轻量文本标签或 Segmented Control。

不要使用大型彩色分类卡片。

## 4.3 Repository Feed Item

每条 Feed 对应一个 Repository。

参考 Bluesky Post 的信息组织方式。

布局：

第一行：

- Publisher Avatar
- Publisher Name
- @username
- Updated Time
- More Menu

第二行：

- Repository Name
- Repository Description

第三行：

- README 摘要
- 可选封面图片
- 重要内容预览

第四行：

- Topics
- Commit Count
- Subscriber Count
- Free / Paid
- Subscribe

视觉要求：

- Feed Item 之间使用细分割线。
- 不需要每条内容都放进独立 Card。
- 头像尺寸约 36–40px。
- Repository 名称清晰突出。
- 描述文字适度紧凑。
- 不要出现巨大封面图。
- 图片只是辅助内容，不是 Feed 的主体。

整体体验应该像在浏览一个高质量的技术社区信息流。

## 4.4 右侧 Sidebar

展示：

Trending Topics

Popular Publishers

Popular Repositories

Suggested Repositories

每个区域保持紧凑。

不要使用大型统计卡片。

---

# 5. Repository Page：核心页面

Repository 页面是产品的核心。

整体设计更接近 GitHub Repository 与现代技术文档阅读器。

不要设计成 Blog 文章详情页。

## 5.1 页面整体布局

采用三栏布局：

第一栏：Repository Main Content

第二栏：Repository File Tree

第三栏：README Table of Contents

布局示意：

```text
┌─────────────────────────────────────────────────────────────────────┐
│ Logo  Discover  Following  Search  Subscriptions  Avatar             │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│ Repository Header                                                   │
│ owner / repository-name                                             │
│ Description                                                         │
│ Topics                                                              │
│ Subscribe                                     Price / Free           │
│                                                                     │
├──────────────────────────────────────────┬──────────────┬───────────┤
│                                          │              │           │
│ README / Files / Commits / About         │ Files Tree   │ On This   │
│                                          │              │ Page      │
│                                          │              │           │
│ Main Content                             │ Directory    │ README    │
│                                          │ Structure    │ Heading 1 │
│ README Markdown                         │              │ Heading 2 │
│                                          │ Files        │ Heading 3 │
│ Code Blocks                              │              │           │
│ Tables                                   │              │           │
│ Images                                   │              │           │
│                                          │              │           │
└──────────────────────────────────────────┴──────────────┴───────────┘
```

## 5.2 Repository Header

Header 位于三栏内容上方，横跨内容区域。

展示：

- Repository Icon
- Owner / Repository Name
- Description
- Topics
- Default Branch
- Last Updated
- Commit Count
- Subscriber Count
- Free / Paid Status

右侧操作：

- Subscribe
- Share
- More

不要设计成大型 Hero Banner。

Repository 名称使用较大的标题字体，但保持技术产品的克制感。

Header 下方设置 Tab：

- README
- Files
- Commits
- About

README 为默认 Tab。

---

# 6. Repository File Tree：右侧目录

这是本次设计的重点之一。

Repository 的文件目录固定在主内容右侧。

它是独立的导航区域，不属于 README 内容。

要求：

1. 展示完整的文件和目录树。
2. 默认展开根目录。
3. 支持展开和收起文件夹。
4. 点击文件可以在主内容区域打开文件。
5. 点击 README.md 返回 README 主页面。
6. 文件夹和文件图标使用 Phosphor Icons。
7. 文件名使用适当的紧凑字体。
8. 当前选中的文件具有轻量背景高亮。
9. Paid 文件显示 Lock 图标。
10. Free 文件不必显示多余的 Unlock 图标。

目录树不要使用过大的行高。

目录树区域应具有独立滚动能力。

在 Repository 页面滚动时，目录树保持 Sticky。

建议宽度：

220–260px。

目录树顶部显示：

- Files
- Branch Selector
- 当前文件数量（可选）

不要加入文件上传、在线编辑等第一版不支持的功能。

---

# 7. README Reader：极客风格文档阅读

README 应该更接近 GitHub README、VitePress、Docusaurus 的阅读体验。

而不是 Substack 的文章阅读样式。

## 7.1 正文

要求：

- 正文最大宽度约 760–820px。
- 正文居左。
- 标题层级清晰。
- H1 不要过大。
- 段落间距适中。
- 代码块使用等宽字体。
- 表格采用简洁边框。
- 引用使用左侧细线。
- 图片保持合理宽度。
- 链接使用统一的 Accent Color。
- 行高适合长篇技术阅读。

## 7.2 Markdown 组件

高质量支持：

- H1–H6
- Paragraph
- Bold / Italic
- Ordered List
- Unordered List
- Blockquote
- Inline Code
- Code Block
- Tables
- Images
- Links
- Task Lists
- Math
- Mermaid（可暂时使用静态示意或 Mock）

代码块需要支持：

- 语言标识
- Copy 按钮
- 横向滚动
- 代码行号（可选）

不要为普通 Markdown 元素添加多余装饰。

## 7.3 README Table of Contents：最右侧目录

README 的目录放在页面最右侧。

不要把 README 的目录放在左边。

根据 README 的 Markdown Heading 自动生成。

支持：

- H1
- H2
- H3

层级缩进。

点击目录项，滚动到对应 Heading。

滚动时自动高亮当前 Heading。

当前目录项使用轻量文字强调或左侧细线标记。

目录区域 Sticky。

建议宽度：

160–200px。

目录标题：

On This Page

如果 README 没有足够的标题，则隐藏此区域。

---

# 8. 三栏布局的交互规则

Repository Main Content、File Tree、README TOC 三个区域独立。

要求：

- 主内容区域独立滚动或采用页面自然滚动，但两侧导航保持 Sticky。
- File Tree 独立滚动。
- README TOC 独立滚动。
- 页面顶部 Repository Header 不应过度占据垂直空间。
- 切换 README / Files / Commits 时，右侧文件树保留。
- 切换 README / Files / Commits 时，README TOC 根据当前内容变化。
- 查看 README 时，显示 README 的 Heading 目录。
- 查看普通文件时，可以显示文件相关信息，不显示 README TOC。
- 查看 Commits 时，最右侧显示 Commit 相关筛选或时间信息。

在较小屏幕下：

- 关闭最右侧 TOC 或改为可展开目录。
- 文件树改为 Drawer。
- 不允许三栏直接挤压。

---

# 9. Free / Paid 内容的视觉表现

付费内容依然保持极客风格。

不要设计成电商商品卡片。

在 Commit 列表中：

- 免费 Commit：正常显示。
- 付费 Commit：正常显示 Commit Message、Hash、时间。
- 付费内容正文：锁定。

访客点击付费 Commit 时：

展示轻量 Locked State：

```text
🔒 Subscriber Access

This version is available to subscribers.

Subscribe to access the latest repository content.

¥29 / month

[Subscribe]
```

不要用大面积模糊遮罩。

不要泄露付费文件正文。

README 默认免费。

Repository Header 中始终保留 Subscribe 入口。

---

# 10. Creator Studio

Creator Studio 同样需要减少商业 SaaS 的花哨感。

参考 GitHub Settings、Linear Settings 和 Substack Dashboard 的简洁信息布局。

左侧轻量导航：

- Overview
- Repositories
- Subscribers
- Earnings
- Payment Settings

不要使用大型渐变统计卡片。

统计数字直接、清楚地展示。

Repository 管理列表采用紧凑表格。

## Access & Pricing

重点保持简单：

### Access Model

- Free
- Paid

### README Access

- Always Free
- Subscribers Only

默认 Always Free。

### Free Access Through

提供两种方式：

- Date
- Specific Commit

例如：

All commits before September 3, 2026 are free.

或者：

Select a commit as the free access boundary.

边界之前的 Commit 内容免费，之后的 Commit 内容需要订阅。

### Subscription Pricing

- Monthly
- Yearly
- Currency

保存后可通过 Visitor Preview 查看实际效果。

不要增加复杂的目录级和文件级权限管理。

---

# 11. Creator Studio 的视觉细节

Repository List：

采用表格或紧凑列表。

字段：

- Repository
- Visibility
- Access Model
- Subscribers
- Updated
- Price

Access & Pricing：

采用简洁表单。

表单标签、说明文字和控件对齐。

不要把每一个设置项放进独立的大型卡片。

---

# 12. Responsive Design

Desktop：

完整三栏布局。

Laptop：

缩小 File Tree 和 TOC 宽度。

Tablet：

隐藏 TOC，File Tree 采用 Drawer。

Mobile：

- 单栏 README。
- 文件目录通过按钮打开。
- TOC 通过浮动目录按钮打开。
- Subscribe 操作保持容易访问。

---

# 13. 最终视觉验收

完成后重点检查：

1. Discover 是否像 Bluesky 一样轻量、自然、有信息流感。
2. Discover 是否避免小红书式图片瀑布流。
3. Repository 页面是否具有明显的 GitHub / Developer Tool 气质。
4. Repository File Tree 是否位于右侧。
5. README TOC 是否位于最右侧。
6. README 是否像技术文档，而不是 Blog 文章。
7. 三栏布局是否比例合理。
8. File Tree 和 TOC 是否 Sticky。
9. Free / Paid 状态是否克制。
10. Creator Studio 是否简洁、专业。
11. Light / Dark Theme 是否一致。
12. 中英文切换是否正常。

最终设计目标：

**A technical home for discoverable, subscribable Git repositories.**

不要把产品做成另一个 Substack。

要让用户感觉自己正在使用一个为 Git 原生知识内容设计的订阅平台。

完成后添加新的提示词文件，并推送远程
