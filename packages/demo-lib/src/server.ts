// @public(server)
export function createServer(port: number) {
  return {
    port,
    listen(): string {
      return `listening on ${port}`
    },
  }
}

/** @public(server) */
export type ServerHandle = ReturnType<typeof createServer>

/** @public(server) */
export const DEFAULT_PORT = 3000

export function internalAuthToken(): string {
  return 'not-for-consumers'
}
