// ruleid: own-hardcoded-secret
const apiKey = 'exemplo0falso1exemplo2'
// ruleid: own-hardcoded-secret
const options = { password: 'exemplo0falso1exemplo2' }

// ok: own-hardcoded-secret
const token = process.env.TOKEN
// ok: own-hardcoded-secret
const fields = { password: 'password' }
