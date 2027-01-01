const PIN = /uses:\s*opengrep\/opengrep@[0-9a-f]{40}\s*#\s*v(\d+\.\d+\.\d+)/

export function pinnedVersion(workflow) {
  const match = PIN.exec(workflow)
  if (!match) throw new Error('no "uses: opengrep/opengrep@<sha> # vX.Y.Z" line in ci.yml')
  return match[1]
}
