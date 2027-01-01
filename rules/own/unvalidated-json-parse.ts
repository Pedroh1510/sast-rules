function bad(response: { body: string }) {
  // ruleid: own-unvalidated-json-parse
  const data = JSON.parse(response.body) as Item
  return data.id
}

function ok(response: { body: string }, settings: string) {
  // ok: own-unvalidated-json-parse
  const data = itemSchema.parse(JSON.parse(response.body))
  // ok: own-unvalidated-json-parse
  return JSON.parse(settings)
}
