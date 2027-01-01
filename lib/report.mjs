import { countByRule } from './findings.mjs'

const escapeData = (text) => text.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A')
const escapeProperty = (text) => escapeData(text).replaceAll(':', '%3A').replaceAll(',', '%2C')
const escapeCell = (text) => text.replaceAll('|', '\\|').replaceAll('\n', ' ')

export function annotation(level, finding) {
  const file = escapeProperty(finding.path)
  const title = escapeProperty(finding.rule)
  return `::${level} file=${file},line=${finding.line},title=${title}::${escapeData(finding.message)}`
}

function findingsTable(findings) {
  const rows = findings.map(
    (f) => `| ${f.severity} | \`${f.rule}\` | \`${f.path}:${f.line}\` | ${escapeCell(f.message)} |`,
  )
  return ['| Nível | Regra | Onde | O que fazer |', '|---|---|---|---|', ...rows]
}

const countLines = (findings) =>
  [...countByRule(findings)].sort((a, b) => b[1] - a[1]).map(([rule, count]) => `- \`${rule}\`: ${count}`)

export function markdown({ added, accepted, info, fixed, growth }) {
  const failed = added.length > 0 || growth.length > 0
  return [
    `## SAST: ${failed ? 'reprovado' : 'aprovado'}`,
    '',
    `${added.length} achado(s) novo(s), ${accepted.length} na linha de base, ${info.length} só informativo(s).`,
    ...(added.length ? ['', '### Novos', '', ...findingsTable(added)] : []),
    ...(growth.length ? ['', '### A linha de base cresceu (só pode diminuir)', '',
      ...growth.map((g) => `- \`${g.rule}\`: ${g.before} → ${g.after}`)] : []),
    ...(fixed.length ? ['', `### ${fixed.length} já corrigido(s)`, '',
      'Tire da linha de base com `npm run sast -- --update-baseline`.'] : []),
    ...(info.length ? ['', '### Informativos', '', ...countLines(info)] : []),
    ...(accepted.length ? ['', '### Linha de base', '', ...countLines(accepted)] : []),
    '',
  ].join('\n')
}
