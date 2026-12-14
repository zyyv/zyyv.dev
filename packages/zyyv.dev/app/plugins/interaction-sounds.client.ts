import { bind, setVolume } from 'cuelume'

export default defineNuxtPlugin(() => {
  setVolume(0.42)
  bind()
})
