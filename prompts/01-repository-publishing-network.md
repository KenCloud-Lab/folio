# 第一版实现任务：Repository Publishing & Subscription Network

## 1. 产品目标

构建一个面向人类与 AI Agent 的 Git Repository 知识出版、订阅、分发和消费平台的第一版完整前端原型。

产品的核心理念：

- Repository is the Publication.
- Publish once. Subscribe everywhere.
- The publishing layer for the Git-native knowledge economy.

产品不是 GitHub 替代品，不是简化版 GitHub，也不是传统 Blog CMS。

它建立在 Git Repository 之上，将 Repository 转化为可阅读、可发现、可订阅、可付费的知识出版物。

创作者通过 Git 客户端生产和 Push 内容，平台负责 Repository 展示、内容分发、订阅管理和访问权限控制。

消费者可以发现、阅读、收藏和订阅 Repository。

第一版只实现前端 UI、Mock 数据和本地交互逻辑。

**所有 Repository 及相关业务数据均为 Mock 数据，不连接真实 Git 仓库，不调用真实支付服务，不接入后端 API。**

---

## 2. 第一版实现边界

### 必须实现

1. Discover：发现公开 Repository。
2. Following：浏览已订阅 Repository 的更新。
3. Search：搜索 Repository、Publisher 和 Topics。
4. Repository Reader：阅读 Repository。
5. Repository Files：浏览文件和目录。
6. Repository Commits：浏览 Commit 历史和版本。
7. Publisher Profile：浏览创作者主页。
8. Subscription Library：管理已订阅的 Repository。
9. Notifications：查看 Repository 更新通知。
10. Creator Studio：管理自己发布的 Repository。
11. Access & Pricing：配置免费访问范围、付费访问范围和订阅价格。
12. Subscribers：管理订阅者。
13. Earnings：查看模拟收益。
14. Payment Settings：查看模拟支付配置。
15. Repository Preview：以访客身份预览免费与付费内容的展示效果。

### 明确不实现

- 真实 Git Clone、Push、Pull。
- 真实 Git 仓库连接。
- 在线编辑 Markdown。
- 网页上传文件。
- 协作编辑。
- Fork、Pull Request、Issue。
- 在线代码运行。
- 真实支付。
- 真实自动续费。
- 真实创作者结算。
- 真实用户注册和登录。
- 真实 API、MCP 服务。
- 后端数据库。
- 真实消息通知。

所有操作均通过 Mock 数据和前端状态模拟。

---

# 3. 全局产品结构

采用桌面端优先的 Web SaaS 产品布局。

整体分为两个主要工作空间：

### A. Reader Space

面向内容消费者。

左侧导航：

- Discover
- Following
- Search
- Subscriptions
- Notifications

底部：

- 用户头像
- Settings
- Creator Studio 入口

### B. Creator Studio

面向 Repository Publisher。

左侧导航：

- Overview
- Repositories
- Subscribers
- Earnings
- Payment Settings

Creator Studio 内部选中 Repository 后，进入 Repository 管理详情。

Repository 管理详情包括：

- Overview
- Content
- Access & Pricing
- Subscribers
- Analytics

Creator Studio 与 Reader Space 使用一致的设计语言，但要有明确的工作空间区分。

不要将 Creator Studio 设计成完全独立的后台管理系统。

---

## 4. 全局设计规范

## 4.1 设计风格

整体参考：

- Substack：出版、阅读、订阅、创作者体验。
- GitHub：Repository、Commit、Branch、File 等信息的准确表达。
- GitBook：知识内容阅读体验。
- 小红书：Discover 内容发现和视觉浏览体验。

设计原则：

- 简洁、专业、现代。
- 强调内容本身，而不是装饰。
- 具有知识出版平台的气质。
- 保留 Git 原生概念，但不让 Git 技术术语成为普通用户的使用障碍。
- 采用清晰的层级、留白、细分割线和统一的组件规范。
- 避免过度使用渐变、阴影、玻璃拟态和装饰性图形。
- 所有页面保持统一的字体、图标、间距和颜色体系。

## 4.2 图标

使用 Phosphor Icons。

要求：

- 全站统一使用 Phosphor Icons。
- 优先使用 Regular 风格。
- 重要操作可使用 Fill 风格。
- 不混用 Lucide、Heroicons 或其他图标库。
- 不使用 Emoji 作为 UI 图标。

## 4.3 国际化

必须完整支持 i18n。

第一版支持：

- English
- 简体中文

要求：

- 所有 UI 文案通过统一的国际化字典管理。
- 不允许在组件中散落硬编码的中文或英文文案。
- 支持用户切换语言。
- 日期、数字、货币和时间格式根据语言环境处理。
- Repository 标题、README、Commit Message 等用户内容不进行自动翻译。
- 默认语言为 English。

## 4.4 多主题

支持：

- Light
- Dark
- System

主题颜色必须通过统一的 Design Tokens 管理。

至少包含：

- Background
- Surface
- Surface Secondary
- Border
- Text Primary
- Text Secondary
- Text Tertiary
- Accent
- Success
- Warning
- Danger
- Free Access
- Paid Access

不要在业务组件中直接写死颜色。

## 4.5 响应式

优先完成 Desktop 设计。

兼容：

- Desktop：1440px 及以上。
- Laptop：1024px - 1439px。
- Tablet：768px - 1023px。
- Mobile：375px - 767px。

在窄屏幕下重新组织导航和内容区域，不允许简单缩放桌面布局。

---

# 5. Mock 数据系统

所有页面必须基于统一的 Mock 数据模型。

不要在不同页面各自创建互不相关的假数据。

建立统一的 Mock Data Layer，并让所有页面共享相同的数据对象。

## 5.1 User

字段：

- id
- name
- username
- avatar
- bio
- website
- location
- joinedAt
- role

至少创建：

- 当前登录用户
- 5 位 Publisher
- 10 位普通消费者

## 5.2 Repository

字段：

- id
- name
- fullName
- slug
- description
- readme
- coverImage
- avatar
- publisherId
- category
- topics
- visibility
- accessModel
- defaultBranch
- branches
- latestCommit
- commitCount
- fileCount
- subscriberCount
- monthlyPrice
- yearlyPrice
- currency
- createdAt
- updatedAt
- publishedAt
- license
- stats

其中：

visibility：

- public
- private

accessModel：

- free
- paid

注意：

Private Repository 和 Paid Subscription 是不同概念。

Private 表示访问对象受到限制。

Paid 表示通过付费订阅获得特定内容访问权益。

不要将两者混为一谈。

## 5.3 Branch

字段：

- id
- name
- isDefault
- latestCommit
- updatedAt
- accessPolicyId

## 5.4 Commit

字段：

- id
- hash
- shortHash
- message
- authorId
- branchId
- repositoryId
- committedAt
- additions
- deletions
- changedFiles
- version

## 5.5 File

字段：

- id
- repositoryId
- path
- name
- type
- content
- size
- updatedAt
- lastCommitId
- accessLevel

type：

- file
- directory

accessLevel：

- free
- paid

## 5.6 Access Policy

这是第一版最重要的数据模型。

每个 Repository 必须具有独立的 Access Policy。

字段：

- id
- repositoryId
- accessModel
- defaultAccess
- freeRules
- paidRules
- createdAt
- updatedAt

freeRules 和 paidRules 必须支持多条规则。

规则类型：

- readme
- historical_commits
- branch
- directory
- file
- latest_content

规则字段：

- id
- type
- enabled
- config

历史内容规则支持：

- older_than_months

Branch 规则支持：

- branchIds

Directory 规则支持：

- paths

File 规则支持：

- paths

Latest Content 规则支持：

- accessLevel

### 特别重要：访问规则的优先级

不要将访问规则简单实现为几个互不相关的 Boolean。

建立统一的 Access Policy Evaluator。

访问判断顺序：

1. Private Repository：只有授权用户可以访问。
2. 免费规则：命中免费规则则允许免费访问。
3. 付费规则：命中付费规则则检查订阅权益。
4. 默认访问规则：没有命中明确规则时，使用 Repository 的默认策略。

如果同一个资源同时命中免费和付费规则，以明确的免费规则优先级为准，并在 UI 中提示规则冲突。

对于时间规则，统一使用 Commit 的 committedAt 作为判断依据。

历史版本的文件必须按照对应 Commit 的时间判断，不能使用当前文件的更新时间代替。

如果数据不足以准确判断资源权限，默认按照付费内容处理，不能意外泄露付费内容。

## 5.7 Subscription

字段：

- id
- userId
- repositoryId
- planId
- status
- startedAt
- expiresAt
- amount
- currency
- billingCycle

status：

- active
- expired
- cancelled

## 5.8 Subscription Plan

字段：

- id
- repositoryId
- name
- billingCycle
- price
- currency
- description
- benefits
- isActive

## 5.9 Order

字段：

- id
- userId
- repositoryId
- planId
- amount
- currency
- status
- createdAt
- paidAt

## 5.10 其他数据

同时创建：

- Notification
- PublisherStats
- Earnings
- PaymentSettings
- ReadingList

所有 Mock 数据必须有合理的关联关系。

例如：

- Repository 必须关联 Publisher。
- Branch 必须关联 Repository。
- Commit 必须关联 Repository 和 Branch。
- File 必须关联 Repository。
- Subscription 必须关联 User 和 Repository。
- Order 必须关联 User、Repository 和 Subscription Plan。

---

# 6. Reader Space 页面

## 6.1 Discover

这是用户进入平台的主要首页。

采用 Substack 与小红书结合的内容发现方式。

页面顶部：

- Logo
- Discover
- Following
- Search
- Notifications
- User Avatar

内容区域：

- 推荐内容
- Trending Repositories
- Recently Published
- Topics

Repository 卡片必须展示：

- Repository Cover
- Repository Name
- Publisher
- Description
- README 内容摘要
- Topics
- 更新时间
- Free / Paid 标识
- Subscriber 数量
- Subscribe 按钮

README 是 Repository 在 Feed 中的展示入口。

不允许把 Repository 设计成传统 Blog Article。

Feed 中的每一条内容都必须对应一个 Repository。

支持不同卡片样式：

- Cover Card
- Text Card
- Data Card
- Code Card

卡片展示内容应由 Mock Repository 的 README 生成。

支持：

- 搜索
- Topic 筛选
- Free / Paid 筛选
- 排序
- 卡片点击进入 Repository Reader

## 6.2 Following

展示用户已订阅的 Repository 更新。

每条更新必须关联：

- Repository
- Publisher
- Latest Commit
- Commit Message
- Updated At

支持：

- All
- Recently Updated
- Reading List

点击 Repository 进入阅读页面。

## 6.3 Search

搜索范围：

- Repository
- Publisher
- README
- Topics

搜索结果分组展示。

支持：

- Repository 搜索
- Publisher 搜索
- Topic 搜索
- Free / Paid 筛选

## 6.4 Repository Reader

这是整个平台最重要的页面。

采用双层结构：

第一层：Repository Header。

展示：

- Repository Name
- Publisher
- Description
- Topics
- Free / Paid
- Subscribe 按钮
- Share
- Updated At

第二层：Repository 内容导航。

- README
- Files
- Commits
- About

默认进入 README。

README 使用完整 Markdown 阅读组件。

支持：

- Heading
- Paragraph
- Bold / Italic
- Lists
- Blockquote
- Code Block
- Inline Code
- Tables
- Images
- Links
- Math

阅读区域必须有合理的最大宽度，保证长篇内容的阅读舒适性。

右侧可选展示：

- Table of Contents
- Repository Information
- Publisher Information
- Subscription Card

### 付费内容展示

当访客访问付费内容时：

不要直接显示空白或简单的 403 错误。

展示付费内容预览：

- 内容标题
- 简短摘要
- 锁定区域
- 付费内容说明
- 订阅价格
- Subscribe CTA

不要在前端 DOM、隐藏元素或 Mock 数据展示层中泄露完整付费正文。

Mock 环境下也要按照真实访问控制思路设计。

## 6.5 Files

展示 Repository 文件树。

支持：

- 展开目录
- 收起目录
- 点击文件
- 文件内容预览
- 文件路径导航
- Free / Paid 标识

点击付费文件时展示订阅提示。

## 6.6 Commits

展示 Git Commit 历史。

每条 Commit 显示：

- Commit Message
- Author
- Date
- Short Hash
- Changed Files
- Additions
- Deletions

支持：

- Branch Filter
- 时间筛选
- 点击 Commit 查看版本
- 查看对应版本文件

历史版本访问必须遵循 Access Policy。

## 6.7 About

展示：

- Description
- Publisher
- Topics
- Created At
- Updated At
- Default Branch
- License
- Repository Stats

## 6.8 Publisher Profile

展示：

- Avatar
- Name
- Username
- Bio
- Website
- Joined Date
- Published Repositories

注意：Follow Publisher 和 Subscribe Repository 是两个不同操作。

Follow Publisher 不自动订阅其所有 Repository。

---

# 7. Subscription Library

展示用户订阅的 Repository。

页面分区：

- All
- Recently Updated
- Reading List
- Categories
- Archived

每个 Repository 卡片展示：

- Repository Name
- Publisher
- Subscription Status
- Subscription Plan
- Expiration Date
- Latest Update

支持：

- 查看 Repository
- 管理订阅
- 添加到 Reading List
- 移出 Reading List
- Archive

所有操作通过 Mock 状态更新。

---

# 8. Notifications

展示：

- Repository Published
- New Commit Published
- Subscription Expiring
- Payment Success
- Payment Failed
- Publisher Announcement

支持：

- 未读 / 已读
- 全部标记为已读
- 点击通知跳转对应页面

Mock 通知必须与 Repository 和 Subscription 数据保持关联。

---

# 9. Creator Studio

## 9.1 Overview

展示创作者的数据总览。

核心数据：

- Published Repositories
- Total Subscribers
- Paid Subscribers
- Monthly Recurring Revenue（模拟）
- Total Earnings
- Recent Activity

展示：

- Subscriber Growth Chart
- Revenue Chart
- Recent Repository Updates
- Recent Subscribers

所有数据必须从 Mock Data Layer 汇总计算，不要在 UI 中写死统计数字。

## 9.2 Repositories

展示创作者拥有的 Repository。

每行显示：

- Repository
- Visibility
- Access Model
- Subscribers
- Monthly Price
- Last Updated
- Status

支持：

- View
- Edit
- Access & Pricing
- Preview
- Publish / Unpublish

第一版的 Publish / Unpublish 仅改变 Mock 状态。

## 9.3 Repository Management

点击 Repository 进入管理页面。

顶部：

- Repository Name
- Publisher
- Status
- Preview
- Save Changes

二级导航：

- Overview
- Content
- Access & Pricing
- Subscribers
- Analytics

### Overview

展示：

- Repository 信息
- 订阅者
- 阅读数据
- 最近更新
- 访问模式

### Content

展示：

- README
- Files
- Branches
- Commits
- Last Published Version

只允许查看和模拟版本更新。

不要实现在线编辑。

---

# 10. Access & Pricing：核心页面

这是本次实现的重点。

必须设计为完整、可操作的设置页面。

页面标题：

Access & Pricing

副标题：

Control what visitors can access for free and what requires a subscription.

采用清晰的分区式布局。

## 10.1 Access Model

提供三种模式：

### Free Repository

所有公开内容免费访问。

### Paid Repository

允许设置免费预览范围，其余内容需要订阅。

### Private Repository

仅授权用户可访问。

必须明确：

- Public / Private 是 Repository 的可见性。
- Free / Paid 是内容访问和商业化模式。

两者不能混为一谈。

## 10.2 Free Access

这是最重要的设置区域。

创作者可以选择免费公开哪些内容。

提供以下规则：

### A. README

选项：

- Always Free
- Subscribers Only

默认 Always Free。

### B. Historical Content

选项：

- All historical content is free
- Content older than a specified period is free
- Historical content is subscribers only

时间范围：

- 1 month
- 3 months
- 6 months
- 12 months

默认：

Content older than 3 months is free.

使用 Commit 的 committedAt 作为判断依据。

### C. Branch Access

支持：

- All branches follow repository access rules
- Default branch is free
- Selected branches are free
- Selected branches are subscribers only

显示 Branch 列表。

允许创作者勾选具体 Branch。

### D. Directory Access

展示 Repository 文件树。

允许创作者选择：

- Free
- Subscribers Only

目录规则需要支持继承。

例如：

/public：Free

/premium：Subscribers Only

### E. File Access

允许指定文件为免费或付费。

提供文件选择器。

### F. Latest Content

允许设置：

- Latest content is free
- Latest content is subscribers only

支持与 Historical Content 规则组合。

例如：

- README：Free
- 3 个月以前的 Commit：Free
- 最近 3 个月的内容：Subscribers Only

这是默认演示配置。

## 10.3 规则预览

设置页面必须有实时规则预览。

展示：

- Visitors Can Access
- Subscribers Can Access

以资源列表的形式呈现。

例如：

Visitors：

- README.md
- Historical Commits
- /public/*
- Public Branch

Subscribers：

- Latest Commits
- /premium/*
- Premium Branch
- Paid Files

创作者修改规则时，预览立即更新。

如果规则之间存在冲突，显示 Warning，并解释冲突原因。

## 10.4 Pricing

提供：

### Free Repository

无需订阅。

### Paid Repository

允许配置：

- Monthly Plan
- Yearly Plan
- Currency
- Price
- Plan Description
- Subscription Benefits

默认演示价格：

- ¥29 / month
- ¥299 / year

支持启用和禁用不同订阅周期。

不要假设所有 Repository 都必须同时提供月付和年付。

## 10.5 Repository Preview

提供两个预览身份：

- Visitor
- Subscriber

点击切换身份后，展示 Repository Reader 的不同访问效果。

Visitor：

- 只能查看免费内容。
- 付费内容显示锁定预览。
- 显示订阅价格和 Subscribe CTA。

Subscriber：

- 可以查看免费和付费内容。
- 显示完整 README、文件和 Commit。

预览必须真正使用 Access Policy Evaluator，而不是简单切换视觉状态。

## 10.6 保存

支持：

- Save Changes
- Discard Changes
- Unsaved Changes 提示
- Save Success Toast

所有修改更新 Mock Data Layer。

页面刷新后保留本地 Mock 状态。

---

# 11. Subscribers

展示 Repository 的订阅者。

字段：

- Avatar
- Name
- Username
- Subscription Plan
- Status
- Started At
- Expires At
- Amount

支持：

- 搜索
- 状态筛选
- Plan 筛选
- 查看订阅详情

模拟：

- Active
- Expired
- Cancelled

---

# 12. Earnings

展示模拟收入。

包括：

- Gross Revenue
- Platform Commission
- Net Earnings
- Pending Settlement
- Paid Out

展示：

- Revenue Chart
- Transaction List
- Repository Revenue Breakdown
- Subscription Plan Breakdown

所有数字由 Mock Orders 和 Commission 数据计算。

不要将模拟收入标记为真实收入。

---

# 13. Payment Settings

展示支付配置 UI。

第一版不接入真实微信支付。

展示：

- Payment Provider：WeChat Pay
- Integration Status：Demo Mode
- Merchant Information
- Platform Commission
- Settlement Settings
- Currency

提供模拟配置入口。

清晰标识 Demo / Mock。

不要模拟真实商户审核成功或真实资金到账。

---

# 14. Subscribe 交互流程

用户点击 Subscribe 后：

### Step 1：选择订阅计划

展示：

- Monthly
- Yearly
- Price
- Benefits

### Step 2：确认订单

展示：

- Repository
- Publisher
- Plan
- Price
- Order Summary

### Step 3：模拟支付

提供：

- WeChat Pay
- Demo Payment Success
- Demo Payment Failed

### Step 4：支付成功

更新：

- Order
- Subscription
- User Entitlement
- Repository Subscriber Count
- Creator Earnings
- Notification

用户立即获得对应 Repository 的付费访问权限。

所有数据变更必须在 Mock Data Layer 中保持一致。

支付失败不得发放订阅权益。

取消订阅后，按照模拟订阅到期时间处理访问权限。

---

# 15. 核心交互验收要求

以下场景必须真实可操作：

### 场景 A：创建付费 Repository

1. 进入 Creator Studio。
2. 打开 Repository。
3. 进入 Access & Pricing。
4. 选择 Paid Repository。
5. 开启 README 免费访问。
6. 设置 3 个月以前的 Commit 免费。
7. 设置最新内容为 Subscribers Only。
8. 设置月费 ¥29。
9. 保存。
10. 打开 Visitor Preview。
11. 验证免费与付费内容正确显示。

### 场景 B：订阅者购买

1. 以 Visitor 身份打开 Repository。
2. 查看 README。
3. 点击付费内容。
4. 看到锁定提示。
5. 点击 Subscribe。
6. 选择 Monthly。
7. 确认订单。
8. 选择 Demo Payment Success。
9. 成功后自动获得订阅权益。
10. 返回 Repository。
11. 原先锁定的内容可以正常阅读。

### 场景 C：延迟公开

1. Publisher 设置 3 个月以前的内容免费。
2. 修改 Mock Commit 日期。
3. 重新计算访问权限。
4. 验证超过 3 个月的 Commit 自动免费。
5. 验证最近 3 个月的 Commit 仍然需要订阅。

### 场景 D：分支权限

1. 设置 main 分支免费。
2. 设置 premium 分支付费。
3. Visitor 可以查看 main。
4. Visitor 无法查看 premium 的付费内容。
5. Subscriber 可以查看两个分支。

### 场景 E：目录权限

1. 设置 /public 为 Free。
2. 设置 /premium 为 Subscribers Only。
3. Visitor 可以浏览 /public。
4. Visitor 无法读取 /premium 的文件正文。
5. Subscriber 可以正常阅读两个目录。

### 场景 F：订阅与收益

1. Visitor 完成模拟支付。
2. Creator Studio 的 Paid Subscribers 增加。
3. Revenue 增加。
4. Orders 增加。
5. Notification 增加。
6. Earnings 页面数据同步更新。

---

# 16. 技术实现要求

1. 使用项目当前已有的技术栈，不要随意更换框架。
2. 如果项目已有组件库和设计系统，优先复用。
3. 如果项目没有统一组件规范，建立统一 Design System。
4. 页面、业务组件、Mock 数据、权限计算逻辑分离。
5. 所有 Mock 数据集中管理。
6. 所有页面通过统一数据层访问 Mock 数据。
7. 不允许每个页面独立硬编码数据。
8. Access Policy Evaluator 必须独立实现并可测试。
9. 所有页面交互使用真实前端状态管理。
10. 使用本地持久化保存用户修改后的 Mock 数据。
11. 不允许使用真实 API。
12. 不允许使用外部支付服务。
13. 不允许使用随机数字生成页面统计数据。
14. 所有交互按钮必须有实际行为。
15. 所有筛选、搜索、弹窗、下拉菜单、Tab 和表单必须可用。
16. 页面切换不能出现空白页面。
17. 不能出现死链接。
18. 不允许使用 Lorem Ipsum。
19. Mock README 必须是具有真实内容结构的 Markdown 示例。
20. Mock Commit 必须有合理的时间顺序、Commit Message 和变更文件。
21. 对无法在纯前端 Mock 环境实现的功能，明确标记 Demo。
22. 不得为了视觉效果伪造真实支付、Git 同步或安全权限能力。

---

# 17. 推荐 Mock Repository 样例

至少创建以下 6 个 Repository：

### 1. The Art of Thinking

类型：Knowledge / Book

README：完整的书籍介绍和章节目录。

付费模式：

- README 免费
- 3 个月以前的内容免费
- 最新章节需要订阅
- ¥29 / month
- ¥299 / year

### 2. Modern AI Engineering

类型：Engineering / Research

README：AI Engineering 技术研究。

付费模式：

- README 免费
- main 分支免费
- research 分支付费

### 3. Personal Knowledge System

类型：Productivity / Knowledge

README：个人知识管理体系。

付费模式：

- README 免费
- /public 免费
- /premium 付费

### 4. Open Source Data Toolkit

类型：Developer Tools

付费模式：

- 全部免费

### 5. Independent Research Journal

类型：Research

付费模式：

- README 免费
- 历史研究免费
- 最近研究付费

### 6. The Complete Cooking Notes

类型：Lifestyle / Cookbook

付费模式：

- README 免费
- 基础食谱免费
- 专业食谱和完整内容付费

每个 Repository 至少包含：

- 3 个 Branch
- 12 个 Commit
- 15 个文件或目录
- 完整 README
- 合理的 Publisher
- Topics
- Free / Paid 访问规则

---

# 18. 最终交付标准

第一版必须是一套完整、连贯、可运行的产品原型。

不能只完成首页，也不能只完成 Access & Pricing 页面。

重点验收：

1. Reader Space 和 Creator Studio 的整体产品结构完整。
2. Discover 到 Repository Reader 的阅读路径完整。
3. Repository 的 Git 信息展示准确。
4. Access & Pricing 设置具有真实的交互逻辑。
5. 免费与付费规则可以组合。
6. Access Policy Evaluator 可以正确判断访问权限。
7. Visitor 与 Subscriber 的阅读体验有明确区别。
8. 模拟订阅、订单和收益数据可以联动。
9. 国际化和多主题完整可用。
10. 全站设计一致，视觉质量达到可用于产品评审的水平。

**实现优先级：**

P0：Access & Pricing、Access Policy Evaluator、Repository Reader、Visitor / Subscriber Preview。

P1：Discover、Following、Creator Studio、Repository Management。

P2：Subscription Library、Subscribers、Earnings、Notifications、Payment Settings。

不要为了追求页面数量而牺牲核心访问权限逻辑。

最终目标是让产品评审人员能够完整体验：

创作者发布一个 Repository → 设置免费与付费边界 → 设置订阅价格 → 用户发现 Repository → 免费阅读 → 订阅付费 → 获得完整访问权限 → 创作者查看订阅和收益。

整个流程必须在 Mock 环境下完整运行。

快速实现，无需验证，我来验证
