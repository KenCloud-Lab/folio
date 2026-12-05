# 增加 Repository Activity：仓库动态信号

请在现有 Discover / Following FeedItem 中增加一个轻量级的 **Repository Activity（仓库动态）** 区域，参考 Bluesky / X 信息流中帮助用户理解内容上下文的辅助信息设计。

## 一、设计目标

目前 FeedItem 主要展示仓库的静态信息：发布者、仓库名称、描述、README 摘要和图片。

但对于一个持续演进的 Git Repository，最重要的信息之一是：**最近发生了什么变化？**

我们希望读者不仅知道这个仓库是什么，还能快速判断它最近是否在持续更新，以及更新的内容是否值得关注。

这个区域不是 GitHub 式的完整 Commit Log，也不是技术监控面板，而是面向普通订阅者的内容更新信号。

## 二、展示位置

在 FeedItem 中增加 Repository Activity 区域：

Publisher
Repository Title
Description
README Preview
Repository Activity
Optional Image
Footer Actions

如果 README Preview 不存在，则 Activity 可以直接接在 Description 后面。

整体保持信息流的连续性，不要增加独立卡片背景，不要使用明显的边框或复杂装饰。

## 三、动态信息的展示规则

根据实际可用数据，选择性展示以下信息：

### 1. 最近更新时间

例如：

- Recently updated · 2 hours ago
- Updated yesterday
- Updated 3 days ago

使用相对时间，鼠标悬停时展示完整时间。

注意：如果仓库只是被同步或元数据刷新，不应错误地显示为内容更新。

### 2. 最近一次 Commit

如果有真实 Commit 数据，优先提取最近一次 Commit 的标题作为动态摘要。

例如：

- Added a new chapter: Building Multi-Agent Systems
- Updated the installation guide
- Added 12 new AI research papers
- Improved the Python examples
- Revised the architecture documentation

Commit Message 应当直接展示，不需要额外增加“Latest commit”这样的冗余标签。

如果 Commit Message 是纯技术性、无意义或自动生成的内容，则不展示。

### 3. 更新规模

如果有真实数据，可以补充轻量级的更新规模信息：

- 8 files changed
- +320 / -85 lines
- 3 new documents
- 12 new papers

优先展示对读者有意义的变化，例如新增文档、新增章节、新增论文。

不要默认展示大量 Git 技术指标。

### 4. 内容变化类型

如果能够根据 Commit 文件路径或变更内容可靠识别，可以增加简单的类型标签：

- New content
- Updated documentation
- New research
- Code update
- New release

不要仅凭仓库名称或描述推测变化类型。

## 四、视觉设计

Repository Activity 应该是一个轻量级的信息层：

- 使用 12px 左右的辅助文字。
- 时间和动态摘要使用次级文本颜色。
- 可以使用一个小型 activity 图标或时间线图标。
- Commit 摘要可以比时间信息稍微突出。
- 更新规模作为辅助信息，使用更浅的颜色。
- 不要使用彩色大标签、状态徽章或卡片。
- 不要让这个区域比 Repository Title 更醒目。

建议视觉效果：

◷ Updated 2 hours ago

Added a new chapter: Building Multi-Agent Systems

3 new documents · 8 files changed

如果只有更新时间，则只显示：

◷ Updated 2 hours ago

如果只有有效 Commit 摘要，则显示：

Added a new chapter: Building Multi-Agent Systems

不要为了填满区域而生成虚假信息。

## 五、数据与逻辑要求

1. 首先检查当前 FeedItem 使用的数据结构，以及现有 GitHub API / Mock 数据中是否已经包含：
   - pushed_at
   - updated_at
   - latest commit SHA
   - commit message
   - commit author
   - commit date
   - changed files
   - additions / deletions

2. 优先复用已有数据，不要为了展示一个小区域重构整个数据层。

3. 如果当前只有 pushed_at，可以展示最近更新时间，但不能伪装成 Commit 动态。

4. 如果没有 Commit 数据，不要虚构 Commit Message、文件变更数量或更新类型。

5. 如果需要扩展 Mock 数据，为不同类型的仓库准备具有代表性的动态：
   - 技术文档仓库
   - AI 研究论文仓库
   - Prompt / Skill 仓库
   - 个人知识库
   - 开源软件项目

6. Mock 数据必须清晰区分真实数据与模拟数据，不能把 GitHub Stars 当作订阅人数，也不能把仓库更新时间当作内容更新次数。

## 六、交互

- 点击 Commit 摘要，可以进入仓库详情页。
- 如果未来支持 Commit Detail，可以将摘要链接到对应 Commit。
- 鼠标悬停时，可以展示完整 Commit Message 和时间。
- 不要增加独立的 Activity Tab 或复杂交互。

## 七、响应式设计

桌面端：
- 动态信息尽可能保持紧凑。
- 避免增加 FeedItem 的整体高度。

移动端：
- 可以自然换行。
- 优先保留更新时间和 Commit 摘要。
- 更新规模信息可以在空间不足时隐藏。

## 八、验收标准

1. FeedItem 能够展示仓库最近的真实动态。
2. 只有更新时间时，不会伪装成 Commit 更新。
3. 没有动态数据时，整个区域自动隐藏。
4. 不会产生重复的时间信息。
5. 不会明显增加 FeedItem 高度。
6. 不破坏现有 Discover / Following 的布局、交互和主题。
7. 所有文本支持现有 i18n 机制。
8. 完成后检查桌面端和移动端实际效果。

最终希望用户在浏览信息流时，不仅看到一个仓库，还能感受到这个知识仓库正在持续生长。

完成后添加新的提示词文件，并推送远程
