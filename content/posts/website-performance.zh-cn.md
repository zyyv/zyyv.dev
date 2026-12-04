---
date: 2026-12-04T00:00:00.000Z
description: 在同一台机器上重建 zyyv.dev 的 12 月 1 日版和 12 月 4 日版，对照首页、文章和 Projects 的冷加载数据与 Lighthouse 分数。
title: zyyv.dev 性能优化实录
tags:
  - Performance
  - Nuxt
  - Vue
lang: zh-cn
---

这篇用 **12 月 1 日主分支的最后一版**和 **12 月 4 日的线上版本**做对比。我把两个提交各自安装、构建，然后在同一台机器上重跑首页、文章列表、文章详情和 Projects。三天里既做了性能优化，也重做了首页和项目画布。首屏内容变了，页面变快或变慢，都得回到浏览器具体在加载什么。

12 月 1 日的首页有大标题、头像，以及往下滚动后才展开的相册区。那时的 Projects 先渲染骨架，浏览器挂载后才请求项目数据。文章已经能预渲染，代码里仍保留客户端查询 Nuxt Content 的路径。之后我沿着三个方向改动，分别是首页媒体、内容数据，以及画布首次渲染和交互。 [12 月 1 日的主分支提交](https://github.com/zyyv/zyyv.dev/commit/c8522d00331453585673309913a1d4aaa82ff9fd) · [12 月 4 日的对照提交](https://github.com/zyyv/zyyv.dev/commit/b6324dbc1b6610a09956bec440b0fe4119ee2ef1)

## 首页 · 先画封面，再决定要不要播放

12 月 1 日首页有专门预加载的头像，首屏没有星空视频。布局中还有一套全站 WebGPU 背景，满足条件时在 Nuxt 就绪后启动。12 月 2 日改版移除了相册路由和旧背景，将星空视频引进了首页。这个中间版本曾使用一份 2.69 MB 的 MP4，随后才转码成约 581 kB 的桌面版，并增加约 309 kB 的窄屏版。这两笔体积是星空视频引入后的改动记录。 [首页改版提交](https://github.com/zyyv/zyyv.dev/commit/df2d536de36a83d478cd412dd753bcadc594120a) · [视频转码和加载调整](https://github.com/zyyv/zyyv.dev/commit/5aa7a9dcbf0fea21b1f76423a2303fda256dfa67)

新版把一帧约 59 kB 的 WebP 交给 `<video>` 的 `poster`。HTML 设置 `preload="none"`，先省略 `src`。等 Nuxt 就绪后，页面可见、视频在视口内，而且用户允许动效、浏览器也未报告省流量模式时，才设置 `src` 并尝试播放。640 px 及以下使用窄屏文件。视频离开视口或页面切到后台时会暂停；已经下载的流量仍然计入账单。

<figure class="post-flow">
  <figcaption>首页媒体加载流程</figcaption>
  <ol>
    <li><strong>先显示封面</strong><span>初始 HTML 显示 WebP 封面，头像、签名和链接可以先出现。</span></li>
    <li><strong>检查播放条件</strong><span>Nuxt 就绪后检查视口、页面可见性、减少动态效果与省流量偏好。</span></li>
    <li><strong>加载适合的 MP4</strong><span>符合条件后，按屏幕宽度选用窄屏或桌面视频。</span></li>
  </ol>
</figure>

两版首页的 LCP 口径相同，Chrome 看到的最大元素却变了。旧版移动样本是头像，桌面样本是标题的一段文字，新版是占据大部分首屏的 `<video>`。因此首页我会同时看 FCP、LCP 和视频字节。FCP 记录首个内容何时出现，LCP 则看最大内容元素何时绘制。它们能同时反映页面早期反馈和大块媒体带来的成本。

## 文章和导航 · 让构建承担内容查询

列表和详情原来都在页面里调用 Nuxt Content 的 `queryCollection()`。服务端能直接查询，切到浏览器端导航时，回退路径却会把存储和查询逻辑带到客户端。仅看构建体积容易忽略这笔开销，逐条记录路由请求才看得出浏览器实际下载了哪些资源。

现在由首页最近文章、文章列表和单篇文章各自的 Nitro API 在服务端查询。页面仍用 `useAsyncData`，构建时生成 HTML 和相应的 Nuxt payload。站内切换时优先取预渲染携带的数据，需要回退时调用同源 API。详情的阅读时长也在服务端算好。当前构建还把文章排版 CSS 从全局入口移入详情页，终端面板等到按钮或快捷键首次触发再加载。 [内容查询和终端加载的提交](https://github.com/zyyv/zyyv.dev/commit/5aa7a9dcbf0fea21b1f76423a2303fda256dfa67)

这次也把以前从预渲染中排除的首页加回去。构建预渲染 `/`、`/posts` 和 `/projects`，沿链接发现文章地址，并在预渲染出错时让构建失败。两个版本都已配置交互触发的路由链接预取，也都关闭了构建清单中可选资源的 `prefetch` 提示，同时保留当前页面需要的 `preload`。这两项在 12 月 1 日已经存在。 [12 月 1 日的 Nuxt 配置](https://github.com/zyyv/zyyv.dev/blob/c8522d00331453585673309913a1d4aaa82ff9fd/nuxt.config.ts) · [12 月 4 日的 Nuxt 配置](https://github.com/zyyv/zyyv.dev/blob/b6324dbc1b6610a09956bec440b0fe4119ee2ef1/nuxt.config.ts)

Nitro 在构建时预压缩公开资源，带指纹的字体和 `/_nuxt/` 构建资源可以长时缓存。在本地生产预览中，当前页面文档是 `max-age=0, must-revalidate`，重新访问时仍可及时检查文章和链接是否更新。这里的冷加载基准关掉了浏览器缓存，长缓存对回访的收益可以另测。

## Projects · 先让项目可读，再挂载预览

12 月 1 日版在浏览器挂载后请求 `/api/repos`。它先显示骨架，等接口返回才渲染分组、项目链接和有官网的卡片。那时已经给 `iframe` 加了浏览器原生的 `loading="lazy"`，但元素会随着项目卡片一起挂载。接口需要从 GitHub 拉取仓库，本身有 10 分钟的内存缓存。 [旧版项目数据接口](https://github.com/zyyv/zyyv.dev/blob/c8522d00331453585673309913a1d4aaa82ff9fd/server/api/repos.get.ts) · [旧版项目卡片](https://github.com/zyyv/zyyv.dev/blob/c8522d00331453585673309913a1d4aaa82ff9fd/app/components/projects/RepoCard.vue)

当前版把项目数据放进随构建发布的本地 JSON，项目名、描述和链接可以直接出现在 HTML 中。网站预览先给出固定宽高比和域名。用户开始操作且卡片落位后，再用 `IntersectionObserver` 处理可见的卡片。卡片至少露出 12% 才进队列，每 240 ms 最多挂载一个，同时最多保留 4 个。移动期间暂停观察与排队，停下来再观察最终位置。

<figure class="post-flow">
  <figcaption>Projects 预览加载流程</figcaption>
  <ol>
    <li><strong>等待操作</strong><span>首屏挂载 0 个预览。用户开始操作后，等画布稳定再观察。</span></li>
    <li><strong>筛选可见卡片</strong><span>卡片至少露出 12% 才进入预览队列。</span></li>
    <li><strong>分批挂载</strong><span>每隔 240 ms 最多挂载一个 iframe，同时保留最多 4 个。</span></li>
  </ol>
</figure>

新版画布在服务端首次排版就占据最终的全屏位置，客户端在里面安排卡片。拖动和缩放在 `requestAnimationFrame` 里合并到画板的一次 `transform` 写入。拖动期间给外层画板合成提示，双指捏合在手势开始时记一次坐标空间，随后的移动直接计算锚点和倍率。冷加载可以覆盖首次落位，拖动的流畅度还得用手势 trace 和帧时间看。 [Projects 的布局与预览设计](/posts/projects-canvas.zh-cn) · [画布交互调优提交](https://github.com/zyyv/zyyv.dev/commit/b93d454ff6c5606da4495a48ba97ba50e3917dd6)

## Benchmark · 12 月 1 日和 12 月 4 日

基线取 2026 年 12 月 1 日 11:33 的 `main` 提交 `c8522d0`，这是主分支当天最后一次提交。对照取 12 月 4 日 14:09 的 `b6324db`，和采集当天线上首页标记的版本一致。两份源码按各自的锁文件还原后，在本地分别进行生产构建和 Wrangler 预览。对比选取两个版本都存在的四条路由。旧版独有的相册和管理页不进入表格，文章详情固定选 **Useful Utils**，这篇文章本身也在对照构建之外。 [版本和逐次数据](/images/posts/website-performance/benchmark.json)

- 桌面使用 1366 × 850，CPU 和网络不限速。移动模拟使用 390 × 844、4 倍 CPU 降速、80 ms 延迟、约 1.97 Mbit/s 下行和 0.82 Mbit/s 上行。
- 每个版本的每条路由、每种模式各跑 3 次，共 48 次。版本交错运行，每次从空白页进入并关闭浏览器缓存。旧版的 `/api/repos` 在测试前预热，保留其正常返回项目卡片的路径。
- 等到文档加载完成，再观察 2.2 秒。传输量统计这个窗口里已完成的同源响应，使用十进制 kB。外站 HTTPS 请求被拦截，Projects 的 `iframe` 只数已经挂载的元素。

表中每格是独立取中位数，按 **12 月 1 日 → 12 月 4 日** 排列。

### 移动模拟

| 页面         |   FCP（ms） |     LCP（ms） | 同源传输（kB） |
| ------------ | ----------: | ------------: | -------------: |
| 首页         | 1,096 → 696 | 1,096 → 1,448 |      384 → 600 |
| 文章列表     | 1,104 → 652 |   1,104 → 652 |      374 → 179 |
| Useful Utils | 1,288 → 736 |   1,288 → 736 |      348 → 284 |
| Projects     |   996 → 700 |     996 → 700 |      434 → 176 |

### 桌面

| 页面         | FCP（ms） | LCP（ms） | 同源传输（kB） |
| ------------ | --------: | --------: | -------------: |
| 首页         | 132 → 268 | 132 → 296 |      446 → 872 |
| 文章列表     | 136 → 168 | 136 → 168 |      433 → 179 |
| Useful Utils | 196 → 188 | 196 → 188 |      944 → 284 |
| Projects     |  88 → 100 |  88 → 100 |      495 → 176 |

### 请求和布局发生了什么

| 指标                                      | 12 月 1 日 | 12 月 4 日 |
| ----------------------------------------- | ---------: | ---------: |
| Useful Utils 桌面端脚本传输               |     289 kB |     181 kB |
| Useful Utils 桌面端 WASM 传输             |     499 kB |       0 kB |
| Projects 首屏 iframe 挂载数（移动与桌面） |         14 |          0 |
| Projects 桌面 CLS                         |          0 |      0.426 |
| Vite 客户端构建产物总量（gzip）           |    1.70 MB |  611.57 kB |

**首页的结果有得有失。** 移动 FCP 提前 400 ms，LCP 晚了 352 ms，总传输多了约 216 kB。三次移动测试里，旧版的最大元素都是头像，新版都是星空视频区域。桌面首页多传了约 426 kB，其中新版窗内传完的 MP4 本身约为 582 kB。转码和延后加载把改版中的 2.69 MB 视频压了下来。和 12 月 1 日无视频的首页比，星空仍是一笔新增的下载开销。

**文章减掉的是实际下载的内容。** Useful Utils 桌面端的同源传输少了约 70%，其中 WASM 从约 499 kB 降到了 0。移动端同一篇少了约 18%，基线的三个移动样本中只有一个在窗口内记到了完整的 SQLite WASM 传输，所以不能用桌面的降幅概括所有设备。构建总量还受相册和管理功能下线影响，衡量阅读一次文章的成本应直接看该路由的请求。

**Projects 的桌面布局仍有回归。** 两种视口下首屏 iframe 都从 14 个变为 0，桌面同源传输也少了约 64%。然而当前版 1366 × 850 的三次测试都出现约 0.426 的 CLS。移动模拟下，两版三次都是 0。三次定向追踪也复现了同一事件。`.projects__board` 进入 `is-arranged` 状态时，报告记录的可见矩形左上角从 `(16, 96)` 跳到 `(683, 425)`。这给桌面首次定位留下了一个可直接复测的回归点。

旧版从 `/posts`、`/posts/useful-utils` 和 `/projects` 进入会先被本地 Worker 重定向到带末尾斜杠的地址。新版配置了 `drop-trailing-slash`，三条规范路径直接返回页面。基准按同一个入口 URL 导航，因此保留了这一次跳转的开销。 [当前 Worker 配置](https://github.com/zyyv/zyyv.dev/blob/b6324dbc1b6610a09956bec440b0fe4119ee2ef1/wrangler.jsonc)

## Lighthouse · 用同条件评分，再看线上波动

同一对本地构建另外各跑了三次 Lighthouse **13.7.0**，都用默认移动模拟、无头 Chrome **158**，并拦截外站 HTTPS 请求。下面是首页的前后对比。分数和每项指标各自取中位数。 [6 次本地评分与 15 次线上评分的数据](/images/posts/website-performance/lighthouse.json)

| 本地移动首页               |        12 月 1 日 |      12 月 4 日 |
| -------------------------- | ----------------: | --------------: |
| Performance 中位数（范围） | **100**（99–100） | **98**（95–98） |
| FCP                        |            1.36 s |          1.12 s |
| LCP                        |            1.51 s |          2.26 s |
| TBT                        |           63.5 ms |            4 ms |
| CLS                        |                 0 |               0 |

首页的 FCP 和 TBT 在这组模拟里改善了，LCP 则随着候选元素换成大块媒体而变长，评分中位数也低了 2 分。这版 Lighthouse 的性能分由 FCP、Speed Index、LCP、TBT 和 CLS 加权得到。其中 TBT 权重 30%，LCP 和 CLS 各 25%，另两项各 10%。 [Chrome 的 Lighthouse 评分说明](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring)

我还用同一版本的 Lighthouse 直接请求了线上 `zyyv.dev` 的 `b6324db`。每组各跑三次，用来观察当前部署的波动。

| 线上页面            | Performance 中位数（范围） | LCP（s） | TBT（ms） | CLS |
| ------------------- | -------------------------: | -------: | --------: | --: |
| 首页 · 移动         |            **96**（93–98） |     2.39 |        30 |   0 |
| 首页 · 桌面         |            **98**（68–98） |     1.02 |         0 |   0 |
| 文章列表 · 移动     |           **91**（65–100） |     1.40 |        37 |   0 |
| Useful Utils · 移动 |           **99**（94–100） |     1.34 |        16 |   0 |
| Projects · 移动     |           **99**（92–100） |     1.28 |        19 |   0 |

首页桌面三次里有一次只有 68 分，那次 LCP 是 3.27 秒，TBT 和 CLS 依然是 0。文章列表一次拿到 100，一次只有 65。用最高的一次来判断是否退步，很容易错过这两个慢样本。

1. **先复查 Projects 桌面首次落位。** 固定 1366 × 850，记录构建输出来的初始卡片位置和挂载后的画板位置。修改后要同时跑 CLS 与画布输入 trace，确认首屏偏移减少，而且拖动时的帧时间没有回退。
2. **单独验证首页什么时候开始播视频。** 线上移动三次 LCP 落在 2.10–3.01 秒，LCP 元素都落在星空 `<video>` 上。可以先对照同一张封面，在「就绪且可见后自动播放」和「明确选择播放后再下载」两种条件下复测，记录 FCP、LCP 和固定时间内的 MP4 字节。报表里的 LCP 资源发现项在这三次都没有估计出提速，优先把播放时机测清楚。
3. **展开文章列表的慢样本。** 65 分那次，报告的服务器响应耗时是 1.52 秒，另外两次分别是 122 ms 和 108 ms。这次还标出了渲染阻塞样式。下一轮保留文档响应的 `CF-Cache-Status` 和 `CF-Ray`，同时看主样式到达与 LCP 的时间关系。另一次列表 TBT 达到 380 ms，值得单独展开主线程长任务。

想复跑线上首页，下面是同版本的移动命令。桌面再加 `--preset=desktop`，每次给 JSON 换个文件名即可。

```bash
npx lighthouse@13.7.0 https://zyyv.dev/ \
  --only-categories=performance --output=json \
  --output-path=./lighthouse-mobile.json \
  --chrome-flags='--headless=new --disable-extensions' \
  --max-wait-for-load=22000 --max-wait-for-fcp=15000
```

真实访问体验要再看现场数据。如果 PageSpeed Insights 有足够的 CrUX 样本，可以按设备查看过去 28 天第 75 百分位的 LCP、INP 和 CLS，对照 **LCP ≤ 2.5 s、INP ≤ 200 ms、CLS ≤ 0.1** 的良好阈值。这里的 TBT 有助于定位加载期间主线程阻塞，INP 则来自读者实际交互。 [Web Vitals 指标和阈值](https://web.dev/articles/vitals) · [PageSpeed Insights 的现场数据说明](https://developers.google.com/speed/docs/insights/v5/about)
