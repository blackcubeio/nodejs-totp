# @blackcube/totp — LLM index

**Role:** time-based one-time passwords of RFC 6238 for Node.js, with named keys and key derivation. Port of the PHP class `Blackcube\Totp\Totp` (`blackcube/totp`): the same key, the same settings and the same timestamp give the same code on both sides. Server only: it runs on `node:crypto`, a TOTP key never goes to a browser.

## Package card

| | |
|---|---|
| Package | `@blackcube/totp` (`package.json:2`) |
| Entry | `src/index.ts` — the class `Totp` and the type `ITotpOptions`; nothing else is public (`package.json:19-25`: one `exports` entry) |
| Class | `Totp` (`src/totp.ts:32`): `setKey`, `generate`, `validate`, `generateKey`, `setWindow` / `getWindow`, `setStep` / `getStep`, `setLength` / `getLength`, `setAlgorithm` / `getAlgorithm` |
| Options | `ITotpOptions` (`src/totp.interfaces.ts:3`): `window`, `step`, `length`, `algorithm`, all optional |
| Defaults | window 1, step 30, length 6 (`src/totp.enums.ts:3-7`), algorithm `'sha1'` (`src/totp.ts:295`) |
| Requires | nothing at runtime (`package.json` has no `dependencies`): `node:crypto` (`createHmac`, `randomBytes`, `timingSafeEqual`) and `Buffer`. Node.js only, not a browser. ES2022 (`tsconfig.json`). |
| Formats | ES module `dist/index.es.js`, CommonJS `dist/index.cjs`, declarations `dist/types/index.d.ts` (`package.json:16-25`) |
| PHP counterpart | `blackcube/totp` (Packagist, GitHub `blackcubeio/totp`), class `Blackcube\Totp\Totp` |
| License | BSD-3-Clause |

## Rules

- The value first, the key identifier last: every method takes `keyIdentifier` as its last argument, `null` by default; `null` means the common key or the common setting.
- The common key is NOT a fallback: an identifier no key was set under throws `Key not found for identifier '<id>'`; no identifier and no common key throws `Common key not found` (`src/totp.ts:246-254`).
- Settings are common unless a key identifier has its own: a getter with an identifier answers its own setting, or the common one (`src/totp.ts:79-87`).
- A mistake throws where it is made: a setting out of range in the constructor or the setter (`src/totp.ts:64-165`), a key empty or not Base32 in `setKey` (`src/totp.ts:183-201`). A refused value leaves the previous setting in place.
- Timestamps are in SECONDS (`src/totp.ts:266-270`), never the milliseconds of `Date.now()`.
- A code is a string of `length` digits, padded with zeros (`src/totp.ts:290`): compare it as a string, never as a number.
- Codes must stay identical to the PHP: a change of the algorithm is checked against the vectors of RFC 6238 and of the PHP class (`src/totp.spec.ts`).

## Parts

| File | Content | Read when |
|---|---|---|
| `codes.md` | `generate`, `validate`, the four settings, the window and the next step, how long a code lasts, the differences with the PHP. | before generating or validating a code, or choosing a step and a window |
| `keys.md` | `setKey`, the common key, named keys, Base32, `generateKey`, derived keys. | before setting a key or deriving one |
| `integration.md` | Installation, formats, a NestJS provider, build, tests and their references. | before plugging the package in or running its tests |
| `extension.md` | What is internal, what does not extend, how a change is made. | before changing the class |
