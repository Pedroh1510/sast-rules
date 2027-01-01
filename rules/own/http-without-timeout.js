async function bad(url, body) {
  // ruleid: own-http-without-timeout
  await fetch(url)
  // ruleid: own-http-without-timeout
  await fetch(url, { method: 'POST' })
  // ruleid: own-http-without-timeout
  await axios.get(url)
  // ruleid: own-http-without-timeout
  await axios.post(url, body)
  // ruleid: own-http-without-timeout
  await axios.post(url, body, { headers: {} })
  // ruleid: own-http-without-timeout
  axios.create({ baseURL: url })
}

async function ok(url, body, signal, options) {
  // ok: own-http-without-timeout
  await fetch(url, { signal: AbortSignal.timeout(5000) })
  // ok: own-http-without-timeout
  await fetch(url, { method: 'POST', signal })
  // ok: own-http-without-timeout
  await fetch(url, { ...options, method: 'POST' })
  // ok: own-http-without-timeout
  await axios.get(url, { timeout: 5000 })
  // ok: own-http-without-timeout
  await axios.post(url, body, { timeout: 5000 })
  // ok: own-http-without-timeout
  axios.create({ baseURL: url, timeout: 5000 })
}
