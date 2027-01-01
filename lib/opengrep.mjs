import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { chmod, mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'

export const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const DOWNLOAD_TIMEOUT_MS = 300_000
const MAX_OUTPUT_BYTES = 256 * 1024 * 1024

export async function readPin() {
  return JSON.parse(await readFile(join(ROOT, 'opengrep.json'), 'utf8'))
}

export function releaseUrl(version, asset) {
  return `https://github.com/opengrep/opengrep/releases/download/v${version}/${asset}`
}

export function pickAsset(pin, platform = `${process.platform}-${process.arch}`) {
  const asset = pin.assets[platform]
  if (!asset) {
    const known = Object.keys(pin.assets).join(', ')
    throw new Error(`no Opengrep binary pinned for "${platform}", expected one of: ${known}`)
  }
  return asset
}

export async function sha256(path) {
  const hash = createHash('sha256')
  await pipeline(createReadStream(path), hash)
  return hash.digest('hex')
}

export async function download(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) })
  if (!response.ok) throw new Error(`download of ${url} failed: HTTP ${response.status}`)
  return Buffer.from(await response.arrayBuffer())
}

const exists = (path) => stat(path).then(() => true, () => false)

export function cacheDir(version) {
  const base = process.env.SAST_CACHE_DIR ?? join(homedir(), '.cache', 'sast-rules')
  return join(base, `opengrep-${version}`)
}

/** Path of the pinned binary. The hash is checked on every run, so a bad cache never executes. */
export async function ensureOpengrep() {
  const pin = await readPin()
  const asset = pickAsset(pin)
  const dir = cacheDir(pin.version)
  const binary = join(dir, asset.name)
  if (!(await exists(binary))) {
    await mkdir(dir, { recursive: true })
    const partial = `${binary}.${process.pid}`
    await writeFile(partial, await download(releaseUrl(pin.version, asset.name)))
    await rename(partial, binary)
  }
  const actual = await sha256(binary)
  if (actual !== asset.sha256) {
    await rm(binary)
    throw new Error(`sha256 of ${asset.name} is ${actual}, expected ${asset.sha256}`)
  }
  await chmod(binary, 0o755)
  return binary
}

export function run(binary, args, options = {}) {
  const result = spawnSync(binary, args, { encoding: 'utf8', maxBuffer: MAX_OUTPUT_BYTES, ...options })
  if (result.error) throw result.error
  return result
}
