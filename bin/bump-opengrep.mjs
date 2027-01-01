#!/usr/bin/env node
// Aligns opengrep.json with the version Dependabot wrote in .github/workflows/ci.yml.
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { download, readPin, releaseUrl, ROOT } from '../lib/opengrep.mjs'
import { pinnedVersion } from '../lib/version.mjs'

const version = pinnedVersion(await readFile(join(ROOT, '.github/workflows/ci.yml'), 'utf8'))
const pin = await readPin()
const assets = await Promise.all(
  Object.entries(pin.assets).map(async ([platform, { name }]) => {
    const binary = await download(releaseUrl(version, name))
    return [platform, { name, sha256: createHash('sha256').update(binary).digest('hex') }]
  }),
)
const next = { version, assets: Object.fromEntries(assets) }
await writeFile(join(ROOT, 'opengrep.json'), `${JSON.stringify(next, null, 2)}\n`)
console.log(`opengrep.json: ${pin.version} -> ${version}. CI checks the signature of this hash.`)
