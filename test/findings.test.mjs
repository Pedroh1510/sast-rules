import assert from 'node:assert/strict'
import { test } from 'node:test'
import { baselineGrowth, compare, toBaseline, toFindings } from '../lib/findings.mjs'

const result = (overrides = {}) => ({
  check_id: overrides.rule ?? 'rule-a',
  path: overrides.path ?? 'src/a.js',
  start: { line: overrides.line ?? 1, col: overrides.col ?? 1 },
  extra: {
    severity: overrides.severity ?? 'WARNING',
    message: 'message',
    lines: overrides.lines ?? 'await x()',
  },
})

const fingerprints = (results) => toFindings(results).map((f) => f.fingerprint)

test('keeps the fingerprint when the code moves or is indented', () => {
  assert.deepEqual(fingerprints([result()]), fingerprints([result({ line: 90, lines: '    await x()' })]))
})

test('changes the fingerprint with the rule, the file or the code', () => {
  const all = [{}, { rule: 'rule-b' }, { path: 'src/b.js' }, { lines: 'await y()' }]
    .flatMap((overrides) => fingerprints([result(overrides)]))
  assert.equal(new Set(all).size, 4)
})

test('tells equal snippets in the same file apart', () => {
  const [first, second] = fingerprints([result({ line: 1 }), result({ line: 2 })])
  assert.notEqual(first, second)
})

test('counts once a finding repeated at the same position', () => {
  assert.equal(toFindings([result(), result()]).length, 1)
})

test('reports only blocking findings outside the baseline as added', () => {
  const baseline = toBaseline(toFindings([result(), result({ path: 'src/gone.js' })]), 'h1')
  const findings = toFindings([result(), result({ line: 2 }), result({ severity: 'INFO', rule: 'rule-i' })])
  const { added, accepted, info, fixed } = compare(findings, baseline)
  assert.deepEqual(added.map((f) => f.line), [2])
  assert.deepEqual(accepted.map((f) => f.line), [1])
  assert.deepEqual(info.map((f) => f.rule), ['rule-i'])
  assert.deepEqual(fixed.map((f) => f.path), ['src/gone.js'])
})

test('INFO never enters the baseline', () => {
  assert.deepEqual(toBaseline(toFindings([result({ severity: 'INFO' })]), 'h1').findings, [])
})

test('baseline may not grow while the rules are the same', () => {
  const base = toBaseline(toFindings([result()]), 'h1')
  const grown = toFindings([result(), result({ line: 2 })])
  assert.deepEqual(baselineGrowth(base, toBaseline(grown, 'h1')), [{ rule: 'rule-a', before: 1, after: 2 }])
  assert.deepEqual(baselineGrowth(base, toBaseline(grown, 'h2')), [])
  assert.deepEqual(baselineGrowth(null, toBaseline(grown, 'h1')), [])
})

test('renaming a file does not count as growth', () => {
  const base = toBaseline(toFindings([result()]), 'h1')
  const renamed = toBaseline(toFindings([result({ path: 'src/new.js' })]), 'h1')
  assert.deepEqual(baselineGrowth(base, renamed), [])
})
