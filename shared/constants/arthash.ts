export type ArthashShape = 'dct' | 'circle' | 'triangle' | 'square' | 'rect' | 'pixel'
export type ArthashColor = 'rgb565' | 'rgb888'
export type ArthashSearchStrategy = 'primitive' | 'topk_uniform'
export type ArthashPixelSmooth = 'nearest' | 'bilinear'

export interface ArthashConfig {
  shape: ArthashShape
  n: number
  color: ArthashColor
  seed: number
  searchEnabled: boolean
  searchStrategy: ArthashSearchStrategy
  nRandom: number
  nTopk: number
  hillClimbSteps: number
  hillClimbMaxAge: number | null
  nAttempts: number
  baseSize: number
  aa: number
  pixelSmooth: ArthashPixelSmooth
  overrideAspect: number | null
  blur: number
  cornerRadius: number
}

export const DEFAULT_ARTHASH_CONFIG: ArthashConfig = {
  shape: 'rect',
  n: 64,
  color: 'rgb565',
  seed: 0,
  searchEnabled: false,
  searchStrategy: 'primitive',
  nRandom: 64,
  nTopk: 8,
  hillClimbSteps: 32,
  hillClimbMaxAge: 8,
  nAttempts: 1,
  baseSize: 512,
  aa: 1,
  pixelSmooth: 'nearest',
  overrideAspect: null,
  blur: 0,
  cornerRadius: 4,
}
