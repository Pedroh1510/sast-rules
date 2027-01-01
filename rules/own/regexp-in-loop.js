function bad(lines, term) {
  for (const line of lines) {
    // ruleid: own-regexp-in-loop
    if (new RegExp(term).test(line)) return line
  }
  // ruleid: own-regexp-in-loop
  return lines.filter((line) => new RegExp(term).test(line))
}

function ok(lines, term) {
  // ok: own-regexp-in-loop
  const re = new RegExp(term)
  return lines.filter((line) => re.test(line))
}
