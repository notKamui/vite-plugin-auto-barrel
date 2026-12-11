import { add } from './math'

/** @public(client) */
export interface ClientOptions {
  baseUrl: string
  retries?: number
}

/** @public(client) */
export function createClient(options: ClientOptions) {
  return {
    async ping(): Promise<string> {
      return `pong:${options.baseUrl}`
    },
    sum(a: number, b: number): number {
      return add(a, b)
    },
  }
}

/** @public(client) */
export type Client = ReturnType<typeof createClient>

/**
 * @public
 * @public(client)
 */
export const CLIENT_VERSION = '1.0.0' as const

/** @public(client) */
export class ClientSdk {
  constructor(readonly options: ClientOptions) {}

  ping(): Promise<string> {
    return createClient(this.options).ping()
  }
}

export function encodePayload(data: unknown): string {
  return JSON.stringify(data)
}
