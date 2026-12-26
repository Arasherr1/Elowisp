import { tuning } from '../game/tuning'

export function resolution(width: number, height: number, ratio: number) {
  const scale = Math.max(1, Math.round(Math.min(width,height) * ratio / tuning.width))
  return { width: Math.ceil(width * ratio / scale), height: Math.ceil(height * ratio / scale), scale }
}
