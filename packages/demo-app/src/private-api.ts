/**
 * Symbols that exist in demo-lib source but are not on the public barrels.
 * One import per line so @ts-expect-error survives formatting.
 */

/* oxlint-disable eslint/no-duplicate-imports, import/no-duplicates -- one expect-error per import */

// @ts-expect-error not on the public root entry
import { secretSauce } from '@auto-barrel/demo-lib'
// @ts-expect-error not on the public root entry
import { createClient as rootCreateClient } from '@auto-barrel/demo-lib'
// @ts-expect-error not on the public root entry
import { createServer as rootCreateServer } from '@auto-barrel/demo-lib'
// @ts-expect-error not on the public client entry
import { encodePayload } from '@auto-barrel/demo-lib/client'
// @ts-expect-error not on the public client entry
import { add as clientAdd } from '@auto-barrel/demo-lib/client'
// @ts-expect-error not on the public server entry
import { internalAuthToken } from '@auto-barrel/demo-lib/server'
// @ts-expect-error source internals are not in package exports
import { secretSauce as deepSecretSauce } from '@auto-barrel/demo-lib/src/math'

export const shouldStayUnused = {
  secretSauce,
  rootCreateClient,
  rootCreateServer,
  encodePayload,
  clientAdd,
  internalAuthToken,
  deepSecretSauce,
}
