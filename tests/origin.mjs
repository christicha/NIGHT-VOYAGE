import assert from 'node:assert/strict'
import { request } from 'node:http'

const port = 3798
const host = 'night.example.com'
const origin = 'https://' + host
Object.assign(process.env, {
  DATA_FILE: ':memory:', PORT: String(port), PUBLIC_ORIGIN: origin, BIND_ADDRESS: '127.0.0.1'
})
await import('../server.ts')

function register(Host, Origin) {
  return new Promise((resolve, reject) => {
    const req = request({
      hostname: '127.0.0.1', port, path: '/register', method: 'POST',
      headers: { Host, Origin, 'Content-Type': 'application/json' }
    }, res => {
      res.resume()
      res.on('end', () => resolve(res))
    })
    req.on('error', reject)
    req.end(JSON.stringify({ name: 'test', password: 'password123' }))
  })
}
assert.equal((await fetch('http://127.0.0.1:' + port + '/healthz')).status, 200)
assert.equal((await register('other.example.com', origin)).statusCode, 403)
assert.equal((await register(host, 'http://' + host)).statusCode, 403)
const response = await register(host, origin)
assert.equal(response.statusCode, 200)
assert.match(response.headers['set-cookie'][0], /; Secure/)
console.log('Origin checks passed')
process.exit(0)
