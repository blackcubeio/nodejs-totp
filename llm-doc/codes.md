# totp — Codes

## API

| Method | Signature | Returns / throws |
|---|---|---|
| `generate` | `(derivationParam: string \| null = null, timestamp: number \| null = null, keyIdentifier: string \| null = null): string` (`src/totp.ts:206`) | the code of the step of `timestamp` (now when `null`), `length` digits padded with zeros; throws when the key is missing |
| `validate` | `(token: string, derivationParam = null, timestamp = null, keyIdentifier = null): boolean` (`src/totp.ts:220`) | `true` when `token` is the code of an accepted step; throws when the key is missing |

`validate` walks the steps `current - window … current + 1` (`src/totp.ts:229`, `TotpTolerance.FutureSteps = 1`, `src/totp.enums.ts:11-13`), never stops at the first match, and compares each candidate with `timingSafeEqual` after a length check (`src/totp.ts:232`): a token of another length is `false`, never an exception.

## Settings

| Setting | Default | Valid values | Setter / getter |
|---|---|---|---|
| `window` | 1 | integer ≥ 0 | `setWindow` / `getWindow` (`src/totp.ts:64-87`) |
| `step` | 30 | integer ≥ 1, seconds | `setStep` / `getStep` (`src/totp.ts:90-113`) |
| `length` | 6 | integer 6 … 10 (`TotpBound`, `src/totp.enums.ts:20-24`) | `setLength` / `getLength` (`src/totp.ts:116-139`) |
| `algorithm` | `'sha1'` | a `createHmac` name whose digest is ≥ 20 bytes: `'sha1'`, `'sha256'`, `'sha512'`; `'md5'` throws | `setAlgorithm` / `getAlgorithm` (`src/totp.ts:146-176`) |

- `new Totp(options)` calls the four setters with the options or the defaults (`src/totp.ts:54-59`): the same checks, the same errors.
- `setX(value, keyIdentifier)` sets the setting of that identifier only; `setX(value)` the common one. Every setter returns `this`.
- `getX(keyIdentifier)` returns the identifier's own setting, else the common one; `getX()` the common one.
- Errors (`Error`, messages as thrown): `Window must be an integer, zero or more, got <v>.`, `Step must be an integer of at least one second, got <v>.`, `Length must be an integer between 6 and 10 digits, got <v>.`, `Unknown hash algorithm "<a>".`, `Hash algorithm "<a>" gives <n> bytes, a code needs 20.`

## Validity

- Accepted steps: `window` before, the current one, one after. `window + 2` codes are valid at any time.
- A code lasts from `window × step` to `(window + 1) × step` seconds after its step started.
- Fifteen minutes: `{ step: 900, window: 1 }` (15–30 min, 3 codes), `{ step: 300, window: 3 }` (15–20 min, 5 codes), `{ step: 30, window: 30 }` (15 min–15 min 30, 32 codes).
- `window: 0`: the current step and the next one.

## Computation

`generateCode` (`src/totp.ts:277-291`, RFC 4226 section 5.3): HMAC of the counter written on 8 bytes, big endian, SIGNED (`writeBigInt64BE`, as `pack('J')` in the PHP: a step before 1970 gives the PHP code); offset = last nibble of the digest; 4 bytes at the offset, first bit masked; modulo `10^length`; padded with zeros. Counter = `floor(timestamp / step)` (`src/totp.ts:266-270`).

## Differences with the PHP

| PHP | Node.js |
|---|---|
| `new Totp(window: 1, step: 300)` | `new Totp({ window: 1, step: 300 })` |
| `generate(keyIdentifier: 'login')` | `generate(null, null, 'login')`: arguments by position |
| `?int $timestamp` | `number \| null`, seconds |
| `InvalidArgumentException` | `Error` |

Same defaults, same checks (`src/Totp.php` of `blackcube/totp`), same codes.
