// What? Turns a database error into a translation key under `errors.`.
// Why? The database reports rule violations as short codes in the error message ("group_limit", "not_allowed", ...),
// the same codes the mobile app translates (fairsplit-mobile utils/errors.ts). Showing the translated sentence
// tells the person what happened in their language instead of a generic failure.
const RPC_ERROR_CODES = [
  'auth_required', 'not_member', 'not_allowed', 'not_found', 'already_resolved',
  'invalid_group_name', 'invalid_participant', 'invalid_payment',
  'invite_invalid', 'invite_used', 'group_limit',
] as const;

export type RpcErrorCode = (typeof RPC_ERROR_CODES)[number];

/** The code found in an error, or null when it is not one of ours (network failure, unexpected error, ...). */
export function rpcErrorCode(error: unknown): RpcErrorCode | null {
  const message = typeof error === 'object' && error && 'message' in error ? String((error as { message: unknown }).message) : '';
  return RPC_ERROR_CODES.find(code => message.includes(code)) ?? null;
}

/** Translation key for an error. `fallbackKey` is used when the error carries no known code. */
export function errorKey(error: unknown, fallbackKey: string): string {
  const code = rpcErrorCode(error);
  return code ? `errors.${code}` : fallbackKey;
}

/** Like errorKey, but also accepts errors thrown in the browser whose message is already a key (guest mode throws those). */
export function thrownErrorKey(error: unknown, fallbackKey = 'errors.unknown'): string {
  if (error instanceof Error && error.message.startsWith('errors.')) return error.message;
  return errorKey(error, fallbackKey);
}
