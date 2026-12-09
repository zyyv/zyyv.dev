export function useMomentClock() {
  const now = useState('moment-clock', Date.now)
  const { resume } = useIntervalFn(() => (now.value = Date.now()), 30_000, { immediate: false })
  onMounted(() => {
    now.value = Date.now()
    resume()
  })
}
