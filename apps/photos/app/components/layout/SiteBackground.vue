<template>
  <div class="site-background" aria-hidden="true" />
</template>

<style scoped>
.site-background {
  position: fixed;
  z-index: 0;
  inset: 0;
  background-color: #e9e9e5;
  background-image:
    radial-gradient(circle, rgb(65 92 75 / 18%) 0 0.06rem, transparent 0.08rem),
    radial-gradient(circle, rgb(105 82 128 / 13%) 0 0.05rem, transparent 0.07rem),
    radial-gradient(circle at 50% 40%, rgb(233 233 229 / 18%), transparent 55%);
  background-position:
    0.8rem 1.4rem,
    2.6rem 3.2rem,
    center;
  background-size:
    5.25rem 5.25rem,
    7.5rem 7.5rem,
    100% 100%;
  pointer-events: none;
}

:global(.dark .site-background) {
  background-color: #11110f;
  background-image:
    radial-gradient(circle, rgb(112 158 129 / 20%) 0 0.06rem, transparent 0.08rem),
    radial-gradient(circle, rgb(142 118 171 / 16%) 0 0.05rem, transparent 0.07rem),
    radial-gradient(circle at 50% 40%, rgb(17 17 15 / 18%), transparent 55%);
}
</style>
