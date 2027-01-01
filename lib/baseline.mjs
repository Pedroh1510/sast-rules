import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { ROOT, readPin, run } from './opengrep.mjs'

export const BASELINE_FILE = '.sast-baseline.json'
export const EMPTY_BASELINE = { rulesHash: null, findings: [] }

/** Identifies what produces findings: the rule files and the Opengrep version. */
export async function computeRulesHash(rulesDir = join(ROOT, 'rules')) {
  const entries = await readdir(rulesDir, { recursive: true, withFileTypes: true })
  const files = entries
    .filter((e) => e.isFile() && /\.ya?ml$/.test(e.name))
    .map((e) => join(e.parentPath, e.name))
    .sort()
  const contents = await Promise.all(files.map((file) => readFile(file)))
  const hash = createHash('sha256').update((await readPin()).version)
  files.forEach((file, i) => hash.update(relative(rulesDir, file)).update(contents[i]))
  return hash.digest('hex')
}

export function parseBaseline(text, origin) {
  const baseline = JSON.parse(text)
  const isValid = Array.isArray(baseline?.findings) &&
    baseline.findings.every((f) => typeof f.rule === 'string' && typeof f.fingerprint === 'string')
  if (!isValid) throw new Error(`invalid baseline in ${origin}: expected {rulesHash, findings: [{rule, path, fingerprint}]}`)
  return baseline
}

export async function readBaseline(path = BASELINE_FILE) {
  try {
    return parseBaseline(await readFile(path, 'utf8'), path)
  } catch (error) {
    if (error.code === 'ENOENT') return EMPTY_BASELINE
    throw error
  }
}

export const writeBaseline = (baseline, path = BASELINE_FILE) =>
  writeFile(path, `${JSON.stringify(baseline, null, 2)}\n`)

function git(args) {
  const { status, stdout, stderr } = run('git', args)
  if (status !== 0) throw new Error(`git ${args.join(' ')} failed (${status}): ${stderr.trim()}`)
  return stdout
}

/** Baseline of the branch a PR targets, or null when that branch has none yet. */
export function readBaseBranchBaseline(branch) {
  git(['fetch', '--quiet', '--depth=1', 'origin', `refs/heads/${branch}`])
  const isPresent = git(['ls-tree', '--name-only', 'FETCH_HEAD', '--', BASELINE_FILE]).trim() !== ''
  if (!isPresent) return null
  return parseBaseline(git(['show', `FETCH_HEAD:${BASELINE_FILE}`]), `${branch}:${BASELINE_FILE}`)
}
