import fs, { existsSync } from 'node:fs'

// ok: own-fs-sync
const config = fs.readFileSync('config.json', 'utf8')

export function route(req, res) {
  // ruleid: own-fs-sync
  res.send(fs.readFileSync(req.file))
}

export const job = async (path) => {
  // ruleid: own-fs-sync
  if (existsSync(path)) return
  // ok: own-fs-sync
  await fs.promises.readFile(path)
}
