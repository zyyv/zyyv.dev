/** Deterministic 0..1 fraction for a string, used to scatter photos by id. */
export function hashFraction(value: string, salt = 0): number {
  let hash = 2166136261 ^ salt
  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0) / 4294967295
}
