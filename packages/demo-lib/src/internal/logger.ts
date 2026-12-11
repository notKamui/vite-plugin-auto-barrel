/** Package-private helper - intentionally not part of the published API. */
export function logDebug(message: string): void {
  if (typeof globalThis !== 'undefined' && 'DEBUG' in globalThis) {
    console.debug(`[demo-lib] ${message}`)
  }
}
