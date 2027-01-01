import assert from 'node:assert/strict'
import { test } from 'node:test'
import { invalidSuppressions } from '../lib/suppressions.mjs'

const lines = (source) => invalidSuppressions('src/a.js', source).map((f) => f.line)

test('accepts a rule followed by the reason', () => {
  assert.deepEqual(lines('await x() // nosemgrep: own-await-in-loop — a ordem importa'), [])
  assert.deepEqual(lines('// nosemgrep: rule-a, rule-b - limite de taxa da API'), [])
  assert.deepEqual(lines('{/* nosemgrep: rule-a — conteúdo fixo */}'), [])
})

test('rejects a suppression without rule or reason', () => {
  assert.deepEqual(lines('ok()\nx() // nosemgrep'), [2])
  assert.deepEqual(lines('x() // nosemgrep: rule-a'), [1])
  assert.deepEqual(lines('x() // nosem: rule-a — '), [1])
  assert.deepEqual(lines('x() // noopengrep — sem regra aqui'), [1])
})

test('ignores the word outside a comment', () => {
  assert.deepEqual(lines("const name = 'nosemgrep'"), [])
})
