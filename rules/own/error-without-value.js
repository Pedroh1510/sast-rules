function bad(mode, allowed) {
  if (mode !== 'en') {
    // ruleid: own-error-without-value
    throw new Error('modo inválido')
  }
  if (!allowed.includes(mode)) {
    // ruleid: own-error-without-value
    throw new RangeError('modo fora da lista')
  }
}

function ok(mode, user) {
  if (mode !== 'en') {
    // ok: own-error-without-value
    throw new Error(`modo inválido "${mode}", esperado "en"`)
  }
  if (user === undefined) {
    // ok: own-error-without-value
    throw new Error('usuário não encontrado')
  }
}
