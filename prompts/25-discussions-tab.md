# Add Discussions Tab to Repository

## 1. 设计目标

在现有 Repository 页面中增加一个独立的 **Discussions** Tab，为每个 Repository 提供专属的讨论空间。

设计参考 GitHub Issues 和 Discussions，但不直接复制 GitHub 的双系统模式。

本产品采用统一的 Issue 模型：

- 每个 Repository 都拥有自己的 Discussions。
- 每个 Discussion 在底层以 Issue 对象实现。
- 用户可以围绕整个 Repository 或其中的具体内容发起讨论。
- 不单独建立 Discussion 和 Issue 两套系统。
- 不将 Issue 限定为 Bug Report 或开发任务，而是将其定义为围绕知识资产发生的、有主题、有上下文、有回复、有状态的讨论单元。

核心原则：

**Every Repository Has Its Own Discussions.**

**Issue = A Contextual Conversation.**

## 2. Repository 导航

在现有 Repository Tab 导航中增加 Discussions：

- Overview
- Files
- Commits
- Discussions
- About

要求：
- 保留现有页面布局、导航样式、字体、间距和交互规范。
- Discussions 使用独立页面，不将讨论列表塞入 Overview 或 README。
- 点击 Discussions 进入当前 Repository 的讨论列表。
- 显示讨论数量作为可选的轻量辅助信息。
- 不改变其他 Tab 的既有功能和布局。

## 3. Discussions 列表页面

采用简洁、易阅读的连续列表设计，不使用大型卡片或社交媒体式瀑布流。

### 页面顶部

展示：

- 标题：Discussions
- 一句简短说明：Discuss ideas, ask questions, and share insights around this repository.
- New Discussion 按钮
- 搜索入口
- 轻量筛选：All、Open、Closed

可选按讨论类型筛选：
- Question
- Idea
- Feedback
- Research

### Discussion Item

每条讨论展示：

1. 发起者 Avatar
2. 发起者名称及 Username
3. Discussion Title
4. Description 摘要（最多两行）
5. Discussion Type Label
6. 关联内容（如果存在）
7. 回复数量
8. 最近活动时间
9. Open / Closed 状态

每条讨论采用紧凑的纵向列表布局，以细分割线区分。

不要默认展示复杂的 Git 元信息，例如 Commit Hash、Branch、Diff 等。

### 排序

支持：
- Recently Updated
- Newest
- Most Discussed

默认按最近更新时间排序。

## 4. Discussion 数据模型

每条 Discussion 实际对应一个 Issue 对象。

包含以下核心字段：

| 字段 | 说明 |
|---|---|
| Title | 讨论主题 |
| Description | 发起者的问题、观点或背景说明 |
| Repository | 所属 Repository |
| Author | 发起者 |
| Type | Question / Idea / Feedback / Research |
| Reference | 可选关联的仓库内容 |
| Comments | 回复和讨论 |
| Reactions | 赞同、反对等反馈 |
| Status | Open / Closed |
| Labels | 其他辅助分类 |
| Created At | 创建时间 |
| Updated At | 最近更新时间 |

### Reference：关联具体内容

Discussion 可以关联整个 Repository，也可以关联其中的具体内容。

支持以下关联类型：
- Repository
- File
- Commit

例如：
- 围绕整个 AI Research Papers 仓库提出一个问题。
- 针对某篇论文的 Markdown 文件发起讨论。
- 针对某次 Commit 的内容变更提出反馈。
- 围绕某个 Prompt 或 Skill 的效果提出建议。

Reference 是可选字段，不要求每条讨论都必须关联具体文件或 Commit。

如果没有关联内容，则默认属于整个 Repository。

## 5. New Discussion

点击 New Discussion，打开创建讨论页面或 Modal。

包含：

- Title：必填
- Description：必填，支持 Markdown
- Type：Question / Idea / Feedback / Research
- Reference：可选，选择 Repository、File 或 Commit
- Labels：可选

提交后：
- 创建一条属于当前 Repository 的 Issue。
- 默认状态为 Open。
- 返回 Discussions 列表。
- 新讨论显示在列表顶部。

不要创建新的 Repository 或 Commit 来保存 Discussion。

Discussion 本身是独立的协作数据对象，不属于仓库文件内容。

## 6. Discussion 详情页面

点击列表中的 Discussion，进入详情页面。

主要内容区域展示：

### Discussion Header
- Discussion Title
- Type Label
- Open / Closed Status
- Author
- Created At
- Reference（如果存在）
- 操作菜单

### Discussion Description
- 完整显示发起者的内容。
- 支持 Markdown 渲染。
- 支持代码块、链接、列表、引用等常用格式。

### Comments
- 按时间顺序展示评论。
- 每条评论显示 Avatar、用户名、时间和内容。
- 支持回复和表情反馈。
- 支持 Markdown 输入和预览。

### Discussion Actions
- Add Comment
- React
- Close Discussion
- Reopen Discussion

仅允许发起者及具有相应管理权限的用户执行管理操作。

不要在第一版实现复杂的评论权限、审核工作流或嵌套多层回复。

## 7. 产品边界与设计原则

1. Repository 是唯一的订阅对象，不提供单独订阅某条 Discussion 的功能。
2. 每条 Discussion 必须归属于一个 Repository。
3. 用户不需要拥有 Repository，也可以在具有权限的前提下发起讨论。
4. Reply 自动继承所属 Discussion 的 Repository。
5. Discussion 不等于 Repository Update，不应伪装成仓库所有者发布的 Commit 更新。
6. Discussion 不要求产生 Git Commit。
7. 讨论中形成的有价值成果，可以由 Repository 所有者整理后，通过 Git 客户端提交到仓库。
8. 不额外创建独立的 Discussion 内容资产系统。
9. 不在第一版实现 GitHub 式复杂 Issue 工作流，例如 Assignees、Milestones、Projects、Pull Request 关联等。

## 8. 第一版实现要求

- 所有数据使用 Mock Data。
- 不连接真实 Git 服务、数据库或后端 API。
- 创建、评论、回复、Reaction、Open / Closed 等操作使用前端状态模拟。
- Mock 数据应覆盖不同 Discussion 类型、不同状态、不同回复数量及不同关联对象。
- 页面需要完整可交互，不要只做静态截图。
- 所有新增组件遵循现有 Design Tokens。
- 支持 Light / Dark / System 主题。
- 全面支持 i18n，所有界面文案使用统一国际化资源，不硬编码中文或英文。
- 使用项目现有图标库和组件体系，不引入额外图标库。

## 9. 验收标准

- Repository 导航中出现独立的 Discussions Tab。
- 可以浏览当前 Repository 的讨论列表。
- 可以按状态和类型筛选讨论。
- 可以创建新讨论。
- 可以进入讨论详情并查看完整内容。
- 可以发表评论、回复和添加 Reaction。
- 可以关闭和重新打开讨论。
- 可以看到 Discussion 与 Repository、File、Commit 的关联。
- 不产生独立于 Repository 的讨论。
- 不把 Discussion 误做成 Repository Update。
- 整体界面与现有 Repository 页面保持一致。

完成后添加新的提示词文件，并推送远程
