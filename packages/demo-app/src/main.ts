import { add, CLIENT_VERSION, scale } from '@auto-barrel/demo-lib'
import { ClientSdk, createClient } from '@auto-barrel/demo-lib/client'
import { createServer, DEFAULT_PORT } from '@auto-barrel/demo-lib/server'

const client = createClient({ baseUrl: 'https://example.test' })
const sdk = new ClientSdk({ baseUrl: 'https://example.test' })
const server = createServer(DEFAULT_PORT)

console.log({
  version: CLIENT_VERSION,
  sum: add(2, 3),
  scaled: scale(10, 2),
  pong: await client.ping(),
  sdk: await sdk.ping(),
  listen: server.listen(),
})
