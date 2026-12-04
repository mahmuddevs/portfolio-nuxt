import ms, { type StringValue } from 'ms'

export function parseDurationToSeconds(
  raw: string | undefined,
  fallbackSec: number,
  options: { allowZero?: boolean } = {},
): number {
  const trimmed = raw?.trim()
  if (!trimmed) return fallbackSec

  let seconds: number | undefined

  // Plain numeric value is treated as seconds for backwards compatibility
  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    seconds = Math.floor(Number(trimmed))
  } else {
    try {
      const parsedMs = ms(trimmed as StringValue)
      if (typeof parsedMs === 'number' && Number.isFinite(parsedMs)) {
        seconds = Math.floor(parsedMs / 1000)
      }
    } catch {
      seconds = undefined
    }
  }

  if (seconds === undefined || !Number.isFinite(seconds)) {
    return fallbackSec
  }

  return options.allowZero
    ? seconds >= 0
      ? seconds
      : fallbackSec
    : seconds > 0
      ? seconds
      : fallbackSec
}
