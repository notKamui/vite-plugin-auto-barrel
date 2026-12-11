function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** @public */
export function add(a: number, b: number): number {
  return a + b
}

/** @public */
export function scale(value: number, factor: number): number {
  return value * clamp(factor, 0, 10)
}

/** @public */
export type NumericFn = (a: number, b: number) => number

export function secretSauce(n: number): number {
  return n * 42
}
