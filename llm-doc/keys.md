# totp — Keys

## API

| Method | Signature | Does |
|---|---|---|
| `setKey` | `(key: string, keyIdentifier: string \| null = null): this` (`src/totp.ts:183`) | stores the key, normalized, under the identifier, or as the common key |
| `generateKey` | `(): string` (`src/totp.ts:241`) | 20 random bytes (`randomBytes`) in Base32, no padding: 32 characters. Returned, NOT set. |

## Common key and named keys

- Storage: the common key in `key`, the named keys in a `Map` (`src/totp.ts:41-43`).
- Lookup (`getCompositeKey`, `src/totp.ts:246-263`): `keyIdentifier === null` → the common key; else the key of that identifier. Missing → `Error`: `Common key not found` or `Key not found for identifier '<id>'`. The common key is never used for a named identifier.
- The settings follow the same identifier: `generate(null, null, 'login')` uses the key, the window, the step, the length and the algorithm of `'login'`, each falling back to the common setting (not the common key).

## Base32

- Normalization (`normalizeBase32`, `src/totp.ts:305-307`): whitespace removed, upper case, trailing `=` removed. `'jbsw y3dp ehpk 3pxp'` and `'JBSWY3DPEHPK3PXP'` are the same key.
- Check in `setKey` (`src/totp.ts:187-192`): empty after normalization → `<label> cannot be empty`; outside `[A-Z2-7]` → `<label> is not a valid Base32 string`. `<label>` is `Common key` or `Key for identifier '<id>'`.
- Decoding (`decodeBase32`, `src/totp.ts:311-334`): the last bits that do not fill a byte are dropped, as in the PHP.

## Derived keys

- With `derivationParam !== null`, the key bytes become `HMAC(algorithm of the identifier, key, derivationParam)` (`src/totp.ts:258-260`); the code is then computed with those bytes.
- A code generated for a parameter validates with that parameter only: one secret serves one code per user, per form, per challenge, with nothing more to store.
- The parameter is any string; the caller chooses and keeps it (user id, form name, challenge salt). An empty string is a parameter, `null` is none.
