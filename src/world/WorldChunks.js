/** Deterministic, coordinate-addressed world sectors. */
export const CHUNK_SIZE = 24;
export const CHUNK_RADIUS = 1;
export const MOBILE_CHUNK_RADIUS = 1;
export const DESKTOP_CHUNK_RADIUS = 2;

export function hashSeed(seed, x, z) {
  let h = (Number(seed) >>> 0) ^ Math.imul((x | 0) + 0x9e3779b9, 0x85ebca6b) ^ Math.imul((z | 0) + 0x7f4a7c15, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return (h ^ (h >>> 16)) >>> 0;
}

export function chunkBiome(cx, cz, seed = 1) {
  if (cx === 0 && cz === 0) return 'meadow';
  if (cz === -1 && cx === 0) return 'forest';
  if (cx === 1 && cz === 0) return 'riverbank';
  if (cz === 1 && cx === 0) return 'rocky';
  if (cx === -1 && cz === 0) return 'meadow';
  return ['meadow', 'forest', 'rocky'][hashSeed(seed, cx, cz) % 3];
}

export function createChunkManifest(seed = 1, radius = CHUNK_RADIUS) {
  const chunks = [];
  for (let cz = -radius; cz <= radius; cz++) {
    for (let cx = -radius; cx <= radius; cx++) {
      chunks.push({ cx, cz, x: cx * CHUNK_SIZE, z: cz * CHUNK_SIZE, size: CHUNK_SIZE, biome: chunkBiome(cx, cz, seed), seed: hashSeed(seed, cx, cz) });
    }
  }
  return chunks;
}

/** Convert world-space coordinates to stable chunk coordinates. */
export function worldToChunk(value) {
  return Math.floor(value / CHUNK_SIZE);
}

/** Build the active square around the camera without depending on load order. */
export function createChunkWindow(worldX, worldZ, seed = 1, radius = CHUNK_RADIUS) {
  const centerX = worldToChunk(worldX);
  const centerZ = worldToChunk(worldZ);
  return createChunkManifest(seed, radius).map(chunk => ({
    ...chunk,
    cx: chunk.cx + centerX,
    cz: chunk.cz + centerZ,
    x: (chunk.cx + centerX) * CHUNK_SIZE,
    z: (chunk.cz + centerZ) * CHUNK_SIZE,
    seed: hashSeed(seed, chunk.cx + centerX, chunk.cz + centerZ),
    biome: chunkBiome(chunk.cx + centerX, chunk.cz + centerZ, seed)
  }));
}
