const SUPPRESSION = /(?:\/\/|\/\*|#)\s*(?:nosem(?:grep)?|noopengrep)\b(.*)$/
const WITH_RULE_AND_REASON = /^\s*:\s*[\w.-]+(?:\s*,\s*[\w.-]+)*\s+(?:—|–|--?)\s+\S.{4,}/

/** Lines whose `nosemgrep` lacks the rule id or the reason. */
export function invalidSuppressions(path, source) {
  return source.split('\n').flatMap((text, index) => {
    const match = SUPPRESSION.exec(text)
    if (!match || WITH_RULE_AND_REASON.test(match[1])) return []
    return [{
      rule: 'nosemgrep-without-reason',
      path,
      line: index + 1,
      severity: 'ERROR',
      message: 'Escreva a regra e o motivo: `// nosemgrep: <regra> — <motivo>`.',
    }]
  })
}
