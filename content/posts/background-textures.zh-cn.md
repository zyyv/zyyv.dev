---
date: 2026-12-04T00:00:00.000Z
description: 从 Damir Sokolovsky 的纹理渐变出发，记录 zyyv.dev 如何用渐变、颗粒和可重复的小图做出有质感的网页背景。
title: 给网页背景加一点质感
tags:
  - Design
  - CSS
lang: zh-cn
---

打开 zyyv.dev，背景从浅蓝慢慢落到沙色。仔细看，色面上还有一层很细的颗粒。点进另一页，底色延续下来，表面的纹理却可能换成斜线、点阵或波纹。我喜欢这种变化，因为即使页面的布局和内容都换了，读起来仍在同一个站里。

## 设计参考 · Damir Sokolovsky 的 20 张纹理渐变

**本文的视觉参考是 Damir Sokolovsky（@heydamir）在 X 分享的「20 textured gradients for your next project」。** 他把 20 种渐变做成狭长的样张，在同一张图里放入色标、渐变和纹理，方便对照色彩与表面细节。 [查看 X 原帖](https://x.com/heydamir/status/2127852614994075657)

<iframe
  src="https://platform.twitter.com/embed/Tweet.html?id=2127852614994075657&amp;dnt=true"
  title="Damir Sokolovsky 在 X 分享的 20 张纹理渐变"
  width="550"
  height="544"
  loading="lazy"
  referrerpolicy="no-referrer"
  style="display: block; max-width: 100%; height: clamp(25rem, 11.5rem + 60vw, 34rem); margin: 1.5rem auto; border: 0"
></iframe>

- **Indigo Hour**（第 1 张）的靛紫渐变过渡到暖粉和浅黄，密排的细斜线贯穿色面，给背景带来明确的方向感。 [查看原图](https://x.com/heydamir/status/2127852614994075657/photo/1)
- **Moon Haze**（第 3 张）让暖灰的亮部从深蓝灰里浮出来。细小的胶片颗粒没有固定方向，视线容易先落在中央的亮部。 [查看原图](https://x.com/heydamir/status/2127852614994075657/photo/3)
- **Kyoto Dusk**（第 4 张）把微小的数字排成网格，叠在深蓝到暖橙的渐变上。远看是一片细点，放大才读得出数字。 [查看原图](https://x.com/heydamir/status/2127852614994075657/photo/4)

这三张放在一起看，纹理的方向和疏密会影响人怎么扫过色面。斜线带着视线走，颗粒让注意力留在明暗变化上，数字网格则给了眼睛一个可以凑近看的细节。样张可以让纹理成为主角，放进博客之后，我更希望读者先看见标题，读下去才留意到背景。

## 同一条渐变，换一层纹理

我把站点背景拆成两个 CSS 背景层。底层用纵向渐变决定大范围的明暗和冷暖，从天空色走到沙色，再收进可以延伸到长文末尾的底色。上层负责局部细节，默认是一张 `128 × 128` 的透明颗粒图，平铺在渐变上方。两层都画在 `body` 的背景里，文字和链接自然在它们上面。

拖动滑块，看同一条渐变铺上颗粒、斜线或数字网格后的效果。滑到最左端可以看到纯渐变。

::texture-preview
::

下面把背景合成写成一个 `body` 示例。`background-image` 中先列出的图层在最上面，`background-repeat` 的最后一项 `no-repeat` 留给渐变。两层各自有大小，调整颗粒的平铺尺寸时，渐变的色标可以按原来的位置保留。

```css
body {
  --site-texture: url('/images/site-grain.png');
  --site-texture-size: 128px 128px;

  background-color: var(--site-background-base);
  background-image:
    var(--site-texture),
    linear-gradient(
      var(--site-background-sky),
      var(--site-background-horizon) 34svh,
      var(--site-background-dune) 61svh,
      var(--site-background-sand) 97svh,
      var(--site-background-base) 140svh
    );
  background-repeat: var(--site-texture-repeat, repeat), no-repeat;
  background-size: var(--site-texture-size), auto;
}
```

站内切换页面时，`data-site-texture` 会换成另一种纹理。Indigo Hour 沿用样张里的斜线思路，用 `repeating-linear-gradient()` 画出细线。Kyoto Dusk 用一张 `160 × 144` 的透明 PNG 保留数字的细节，再把整张小图反复铺开。Red Horizon 的点阵可以用两层错开的径向渐变画出来。它们共享同一组渐变色标，所以从首页走到文章页时，眼睛能认出那条从冷到暖的过渡。

## 用最小的字来检查纹理

看大标题很容易高估背景的可读性。我会把视线移到日期、正文里的链接和代码注释，尤其是它们跨过渐变时。浅色主题下，深字落在较暗的区域需要留意。深色主题下，浅字更容易在较亮的位置显得发灰。测对比度时，可以先找文字实际覆盖的、对比最低的一块。WCAG 2.2 的 AA 级要求普通文字至少达到 4.5:1，大号文字至少达到 3:1。 [W3C 对比度指南](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

调纹理时，我会先用正常大小读一段正文，再缩窄窗口看同一段。窄屏会让文字和背景的交叠位置发生变化，也更容易看出斜线和点阵有没有抢过字形。要是读着读着总能注意到背景，我会先把纹理的明暗压低，再看浅色和深色主题各自的效果。从标题一路读到页脚，最后只在停下来时看见那层细节，对这个博客来说就刚好。
