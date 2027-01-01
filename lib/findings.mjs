import { createHash } from 'node:crypto'

const BLOCKING = new Set(['ERROR', 'WARNING'])
const FINGERPRINT_LENGTH = 24

const normalize = (code) => code.split('\n').map((line) => line.trim()).join('\n')

const hash = (parts) =>
  createHash('sha256').update(parts.join('\0')).digest('hex').slice(0, FINGERPRINT_LENGTH)

const byPosition = (a, b) =>
  a.path.localeCompare(b.path) || a.line - b.line || a.col - b.col || a.rule.localeCompare(b.rule)

/** Opengrep repeats a finding once per metavariable binding: keep one per rule and position. */
function dedupe(findings) {
  const byKey = new Map(findings.map((f) => [`${f.rule}\0${f.path}\0${f.line}\0${f.col}`, f]))
  return [...byKey.values()]
}

/**
 * The fingerprint ignores the line number and the indentation, so moving code around
 * keeps it. Equal snippets in the same file are told apart by their order.
 */
export function toFindings(results) {
  const findings = results.map((r) => ({
    rule: r.check_id,
    path: r.path,
    line: r.start.line,
    col: r.start.col,
    severity: r.extra.severity,
    message: r.extra.message,
    code: normalize(r.extra.lines),
  }))
  const seen = new Map()
  return dedupe(findings).sort(byPosition).map(({ code, ...finding }) => {
    const base = hash([finding.rule, finding.path, code])
    const index = seen.get(base) ?? 0
    seen.set(base, index + 1)
    return { ...finding, fingerprint: `${base}-${index}` }
  })
}

export const isBlocking = (finding) => BLOCKING.has(finding.severity)

export function compare(findings, baseline) {
  const known = new Set(baseline.findings.map((f) => f.fingerprint))
  const current = new Set(findings.map((f) => f.fingerprint))
  const blocking = findings.filter(isBlocking)
  return {
    added: blocking.filter((f) => !known.has(f.fingerprint)),
    accepted: blocking.filter((f) => known.has(f.fingerprint)),
    info: findings.filter((f) => !isBlocking(f)),
    fixed: baseline.findings.filter((f) => !current.has(f.fingerprint)),
  }
}

export function toBaseline(findings, rulesHash) {
  return {
    rulesHash,
    findings: findings.filter(isBlocking).map(({ rule, path, fingerprint }) => ({ rule, path, fingerprint })),
  }
}

export function countByRule(findings) {
  const counts = new Map()
  for (const { rule } of findings) counts.set(rule, (counts.get(rule) ?? 0) + 1)
  return counts
}

/**
 * The baseline only shrinks. It may grow in one case: the rules themselves changed.
 * Counting per rule (not per fingerprint) lets a file be renamed.
 */
export function baselineGrowth(base, head) {
  if (!base || base.rulesHash !== head.rulesHash) return []
  const before = countByRule(base.findings)
  return [...countByRule(head.findings)]
    .map(([rule, count]) => ({ rule, before: before.get(rule) ?? 0, after: count }))
    .filter(({ before: old, after }) => after > old)
}
