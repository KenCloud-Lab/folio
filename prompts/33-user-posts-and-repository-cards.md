# FeedItem 第三轮重构：支持用户发言与 Repository 分享卡片

## 一、产品目标

当前 FeedItem 主要展示 Repository Preview Card，整体效果类似在 Twitter/X 上分享 GitHub 仓库。

现在需要进一步增加用户自己的发言内容。

产品应该采用：

**Social Post + Repository Link Preview**

即用户发布一条动态，在动态正文中表达自己的观点、推荐理由、使用体验或发现，并在正文下方附带一个 Repository Preview Card。

视觉参考 Bluesky 用户发布文字并附带外部链接卡片的方式。

核心原则：

- 用户发言属于 Post。
- Repository Card 属于被分享的资源。
- 两者是独立的数据对象。
- Repository Card 是动态的主要内容附件。
- 用户可以不写文字，直接分享 Repository。

## 二、FeedItem 的最终结构

统一为：

```text
[Avatar]  Display Name · @username · Time       [...]

          User Post Content

          ┌──────────────────────────────────┐
          │                                  │
          │        Repository Cover          │
          │                                  │
          ├──────────────────────────────────┤
          │ Repository Title                 │
          │ Repository Description           │
          │ github.com / owner / repo        │
          └──────────────────────────────────┘

          Repository Activity (optional)

          #Topic1  #Topic2                    Free

          Discussion   Repost   Like   Save   Share   More
```

### 1. 用户发言区域

位于作者信息下方、Repository Preview Card 上方。

要求：

- 使用正常的 Bluesky Post 正文排版。
- 字号约 15–16px。
- 行高约 1.45。
- 正文颜色使用主要文本颜色。
- 支持多行文本。
- 支持 URL、@mention 和 #hashtag 的链接化。
- 支持合理的换行。
- 不使用独立卡片背景。
- 不使用标题式大字号。

如果用户没有填写发言内容，则隐藏整个正文区域，不留下空白。

不要自动生成推荐文案。

### 2. Repository Preview Card

继续保留现有 Preview Card。

要求：

- 整张卡片可以点击进入 Repository。
- 图片、标题、描述和仓库来源保持完整。
- 不要将用户发言和仓库描述混淆。
- 不要重复显示相同内容。
- 卡片视觉保持 X/Twitter Website Preview Card 风格。

### 3. Repository Activity

如果有真实仓库更新信息，可以展示在卡片下方。

但需要区分：

- 用户发布这条 Post 的时间。
- Repository 最近更新时间。

不能将两者混淆。

### 4. Topics 与操作栏

保留当前 Topics 和 Bluesky 风格六操作栏：

Discussion / Repost / Like / Bookmark / Share / More。

## 三、发布流程

增加或调整发布入口，支持用户分享 Repository。

发布过程：

1. 用户选择或粘贴一个 Repository URL。
2. 系统识别 Repository。
3. 展示 Repository Preview Card。
4. 用户可以填写自己的推荐文字。
5. 用户发布 Post。

发布界面应当支持：

- 只填写 Repository，不写文字。
- 填写文字并附带 Repository。
- 编辑或移除已选择的 Repository。
- 发布前预览最终效果。

不要要求用户必须填写推荐文字。

## 四、数据模型

检查现有数据结构，必要时区分：

Post：
- id
- author_id
- content
- created_at
- repository_id
- repost_of（optional）

Repository：
- id
- owner
- name
- full_name
- description
- html_url
- cover_image
- topics
- pricing
- latest_activity

重要：

1. Post 和 Repository 必须是独立实体。
2. 多条 Post 可以引用同一个 Repository。
3. 不要将 Post.content 写入 Repository.description。
4. Repository 的更新不能覆盖用户原有的推荐文字。
5. Repost 应当引用原始 Post，而不是创建一个新的 Repository。
6. 用户可以对同一个 Repository 发表多条不同的 Post。

如果当前仅使用 Mock 数据，可以先完成前端数据模型和模拟发布流程。

## 五、Feed 数据展示

Discover：

- 展示用户推荐的 Repository Post。
- 支持不同用户推荐同一个仓库。
- 保持社交时间线的内容组织方式。

Following：

- 展示关注用户发布的 Post。
- 展示用户 Repost 的内容。
- 后续可以加入已订阅 Repository 的更新动态。
- 清楚区分用户推荐与仓库自动更新。

不要把 Repository 自动更新伪装成用户发言。

## 六、验收标准

必须检查以下情况：

1. 用户有发言 + Repository Card。
2. 用户没有发言 + Repository Card。
3. 用户有发言但没有 Repository。
4. 两个不同用户推荐同一个 Repository。
5. 同一个用户多次推荐同一个 Repository。
6. Repository 更新后，原来的用户发言仍然保持不变。
7. Repost 保留原始发布者信息和原始内容。
8. 卡片点击正常进入 Repository。
9. 所有互动功能正常。

最终目标：

让 Feed 不再只是 GitHub 仓库卡片的集合，而是由用户观点、知识发现和 Repository 共同构成的社交信息流。

完成后添加新的提示词文件，并推送远程
