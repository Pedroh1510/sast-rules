#!/usr/bin/env node
// Scans the current repo and fails only on findings that are not in its baseline.
import { existsSync } from 'node:fs'
import { appendFile, mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { computeRulesHash, readBaseBranchBaseline, readBaseline, writeBaseline } from '../lib/baseline.mjs'
import { baselineGrowth, compare, toBaseline, toFindings } from '../lib/findings.mjs'
import { ensureOpengrep, ROOT, run } from '../lib/opengrep.mjs'
import { annotation, markdown } from '../lib/report.mjs'
import { invalidSuppressions } from '../lib/suppressions.mjs'

const DEFAULT_TARGETS = ['src', 'server']

async function scan(targets, sarif) {
  const binary = await ensureOpengrep()
  const dir = await mkdtemp(join(tmpdir(), 'sast-'))
  const json = join(dir, 'result.json')
  try {
    const args = ['scan', '--no-rewrite-rule-ids', '--config', join(ROOT, 'rules'), `--json-output=${json}`]
    const { status, stderr } = run(binary, [...args, ...(sarif ? [`--sarif-output=${sarif}`] : []), ...targets])
    if (status !== 0) throw new Error(`opengrep failed (${status}): ${stderr}`)
    return JSON.parse(await readFile(json, 'utf8'))
  } finally {
    await rm(dir, { recursive: true })
  }
}

async function findInvalidSuppressions(paths) {
  const sources = await Promise.all(paths.map((path) => readFile(path, 'utf8')))
  return paths.flatMap((path, i) => invalidSuppressions(path, sources[i]))
}

async function publish(report) {
  const text = markdown(report)
  console.log(text)
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, text)
  if (process.env.GITHUB_ACTIONS) for (const f of report.added) console.log(annotation('error', f))
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { sarif: { type: 'string' }, 'update-baseline': { type: 'boolean' } },
  })
  const targets = positionals.length ? positionals : DEFAULT_TARGETS.filter((dir) => existsSync(dir))
  if (targets.length === 0) throw new Error(`nothing to scan: none of ${DEFAULT_TARGETS.join(', ')} exists`)

  const result = await scan(targets, values.sarif)
  if (result.paths.scanned.length === 0) throw new Error(`no file scanned in ${targets.join(', ')}`)
  for (const error of result.errors) console.warn(`opengrep: ${error.message}`)

  const findings = toFindings(result.results)
  const suppressions = await findInvalidSuppressions(result.paths.scanned)
  if (values['update-baseline']) await writeBaseline(toBaseline(findings, await computeRulesHash()))

  const baseline = await readBaseline()
  const baseBranch = process.env.GITHUB_BASE_REF
  const growth = baseBranch ? baselineGrowth(readBaseBranchBaseline(baseBranch), baseline) : []
  const comparison = compare(findings, baseline)
  const report = { ...comparison, added: [...suppressions, ...comparison.added], growth }
  await publish(report)
  if (report.added.length || growth.length) process.exitCode = 1
}

await main()
