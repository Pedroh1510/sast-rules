import assert from 'node:assert/strict'
import { test } from 'node:test'
import { annotation, markdown } from '../lib/report.mjs'

const finding = { rule: 'rule-a', path: 'src/a.js', line: 3, severity: 'ERROR', message: 'a | b' }
const empty = { added: [], accepted: [], info: [], fixed: [], growth: [] }

test('escapes what could forge another workflow command', () => {
  const text = annotation('error', { ...finding, path: 'a,b:c.js', message: '100%\n::error::x' })
  assert.equal(text, '::error file=a%2Cb%3Ac.js,line=3,title=rule-a::100%25%0A::error::x')
})

test('passes with nothing new and fails with a new finding', () => {
  assert.match(markdown({ ...empty, accepted: [finding] }), /SAST: aprovado/)
  const failed = markdown({ ...empty, added: [finding] })
  assert.match(failed, /SAST: reprovado/)
  assert.match(failed, /`src\/a\.js:3` \| a \\\| b/)
})

test('shows growth, fixed and informative findings', () => {
  const text = markdown({ ...empty, info: [finding], fixed: [finding], growth: [{ rule: 'rule-a', before: 1, after: 2 }] })
  assert.match(text, /reprovado/)
  assert.match(text, /`rule-a`: 1 → 2/)
  assert.match(text, /1 já corrigido/)
  assert.match(text, /### Informativos/)
})
