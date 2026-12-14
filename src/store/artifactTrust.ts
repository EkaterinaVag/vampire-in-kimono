import type { ArtifactId } from './types'

export const ARTIFACT_TRUST: Record<ArtifactId, number> = {
  wisdom_purr: 20,
  rattle: 20,
  heart_in_dill: 25,
  silent_step: 20,
  fur_clump: 15,
}

export function calculateTrust(artifacts: readonly ArtifactId[]) {
  const total = [...new Set(artifacts)].reduce((sum, id) => sum + ARTIFACT_TRUST[id], 0)
  return Math.min(100, total)
}
