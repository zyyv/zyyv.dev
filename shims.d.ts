/// <reference types="@vgpu/wgsl/wgsl-types" />

// Global compile-time constants
declare let __DEV__: boolean

declare module '@lhlyu/vue-virtual-waterfall' {
  import type { DefineComponent } from 'vue'

  export const VirtualWaterfall: DefineComponent<Record<string, unknown>, object, unknown>
}
