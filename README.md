# sast-rules

Regras do [Opengrep](https://github.com/opengrep/opengrep) e o workflow reutilizável que os meus repositórios usam no CI.

## O que tem aqui

- `rules/vendor/`: regras de segurança copiadas do `opengrep/opengrep-rules` num commit fixo. Origem em `rules/vendor/ORIGIN.md`, licença em `rules/vendor/LICENSE` (LGPL 2.1 com Commons Clause).
- `rules/own/`: regras próprias de desempenho, boas práticas e segredo no código. Cada uma tem um exemplo que dispara e um que não dispara.
- `bin/sast.mjs`: roda o Opengrep e compara com a linha de base do repositório.
- `.github/workflows/sast.yml`: o job chamado pelo `ci.yml` de cada repositório.

## Como funciona

- Só achado **novo** de nível ERROR ou WARNING reprova. INFO aparece só no resumo.
- Os achados que já existiam ficam em `.sast-baseline.json`, no repositório analisado. Esse arquivo só pode diminuir; a exceção é quando as regras ou a versão do Opengrep mudam.
- Falso positivo: `// nosemgrep: <regra> — <motivo>`. Sem a regra ou sem o motivo, reprova.
- O binário tem versão e sha256 fixos em `opengrep.json`. O CI daqui confere a assinatura desse sha256; quem roda a análise confere o sha256 toda vez.

## Usar num repositório

```yaml
  sast:
    name: SAST
    permissions:
      contents: read
      security-events: write
    uses: Pedroh1510/sast-rules/.github/workflows/sast.yml@<sha> # v1.0.0
```

Crie a linha de base com `node <pasta do sast-rules>/bin/sast.mjs --update-baseline`. As pastas analisadas são `src/` e `server/`; `.semgrepignore` tira o que não interessa.

## Atualizar o Opengrep

O Dependabot abre um PR quando a versão nova completa 7 dias. O PR fica vermelho até você rodar `npm run bump-opengrep` nele, que grava o novo sha256.

## Testes

```bash
npm test            # script e linha de base
npm run test:rules  # exemplos das regras
```
