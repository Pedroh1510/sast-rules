#!/usr/bin/env node
// Runs the pinned Opengrep with the given arguments.
import { ensureOpengrep, run } from '../lib/opengrep.mjs'

const { status } = run(await ensureOpengrep(), process.argv.slice(2), { stdio: 'inherit' })
process.exitCode = status ?? 1
