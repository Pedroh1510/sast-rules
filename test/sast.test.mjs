import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, test } from 'node:test'
import { BASELINE_FILE } from '../lib/baseline.mjs'
import { pickAsset, readPin, ROOT } from '../lib/opengrep.mjs'
import { pinnedVersion } from '../lib/version.mjs'

const BAD = 'export async function f(xs) {\n  for (const x of xs) {\n    await g(x)\n  }\n}\n'
const GOOD = 'export const f = (xs) => Promise.all(xs.map(g))\n'
let origin
let repo

const git = (cwd, ...args) => {
  const identity = ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'core.hooksPath=/dev/null']
  const { status, stderr } = spawnSync('git', [...identity, ...args], { cwd, encoding: 'utf8' })
  assert.equal(status, 0, stderr)
}

const sast = (args = [], env = {}) => {
  const { GITHUB_ACTIONS, GITHUB_BASE_REF, GITHUB_STEP_SUMMARY, ...clean } = process.env
  return spawnSync('node', [join(ROOT, 'bin/sast.mjs'), ...args], {
    cwd: repo, encoding: 'utf8', env: { ...clean, ...env },
  })
}

const commitAll = () => {
  git(repo, 'add', '-A')
  git(repo, 'commit', '-qm', 'x')
}

beforeEach(async () => {
  const dir = await mkdtemp(join(tmpdir(), 'sast-test-'))
  origin = join(dir, 'origin.git')
  repo = join(dir, 'repo')
  git(dir, 'init', '-q', '--bare', '-b', 'main', origin)
  git(dir, 'init', '-q', '-b', 'main', repo)
  git(repo, 'remote', 'add', 'origin', origin)
  await mkdir(join(repo, 'src'))
})

afterEach(() => rm(join(repo, '..'), { recursive: true }))

test('fails on a new finding, passes once it is in the baseline or fixed', async () => {
  await writeFile(join(repo, 'src/a.js'), BAD)
  const first = sast()
  assert.equal(first.status, 1, first.stderr)
  assert.match(first.stdout, /own-await-in-loop/)
  assert.equal(sast(['--update-baseline']).status, 0)
  assert.equal(sast().status, 0)
  await writeFile(join(repo, 'src/a.js'), GOOD)
  const fixed = sast()
  assert.equal(fixed.status, 0)
  assert.match(fixed.stdout, /1 já corrigido/)
})

test('a PR cannot hide a new finding by growing the baseline', async () => {
  await writeFile(join(repo, 'src/a.js'), GOOD)
  sast(['--update-baseline'])
  commitAll()
  git(repo, 'push', '-q', 'origin', 'main')
  await writeFile(join(repo, 'src/a.js'), BAD)
  sast(['--update-baseline'])
  const pr = sast([], { GITHUB_BASE_REF: 'main' })
  assert.equal(pr.status, 1, pr.stderr)
  assert.match(pr.stdout, /0 → 1/)
})

test('accepts nosemgrep with a reason and rejects it without one', async () => {
  const suppressed = (comment) => BAD.replace('await g(x)', `await g(x) // ${comment}`)
  await writeFile(join(repo, 'src/a.js'), suppressed('nosemgrep: own-await-in-loop — a ordem importa'))
  assert.equal(sast().status, 0)
  await writeFile(join(repo, 'src/a.js'), suppressed('nosemgrep: own-await-in-loop'))
  const result = sast([], { GITHUB_ACTIONS: 'true' })
  assert.equal(result.status, 1)
  assert.match(result.stdout, /::error file=src\/a\.js,line=3,title=nosemgrep-without-reason/)
})

test('fails instead of passing when there is nothing to scan', async () => {
  const empty = sast()
  assert.equal(empty.status, 1)
  assert.match(empty.stderr, /no file scanned/)
  await rm(join(repo, 'src'), { recursive: true })
  assert.match(sast().stderr, /nothing to scan/)
})

test('rejects a broken baseline file', async () => {
  await writeFile(join(repo, 'src/a.js'), GOOD)
  await writeFile(join(repo, BASELINE_FILE), '{"findings": [1]}')
  const result = sast()
  assert.equal(result.status, 1)
  assert.match(result.stderr, /invalid baseline/)
})

test('opengrep.json follows the version Dependabot sees in ci.yml', async () => {
  const workflow = await readFile(join(ROOT, '.github/workflows/ci.yml'), 'utf8')
  const pin = await readPin()
  assert.equal(pin.version, pinnedVersion(workflow), 'run `npm run bump-opengrep`')
  assert.throws(() => pinnedVersion('uses: opengrep/opengrep@v2'), /no "uses/)
  assert.throws(() => pickAsset(pin, 'sunos-x64'), /sunos-x64/)
})
