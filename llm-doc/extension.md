# totp — Extension

The package does not extend by configuration: it has one class, four settings and the keys. A new behaviour is a change of the class, made in the PHP and here together, so that both keep giving the same codes.

## Changing the class

In this order:

1. Change the PHP class (`blackcube/totp`, `src/Totp.php`) and take from it the codes of the new case: they become new entries of `PHP_VECTORS` (`src/totp.spec.ts`).
2. Change `src/totp.ts`: the same rule, the same check, the same message.
3. Run `npm test`: the RFC vectors and every PHP vector stay green.
4. Document it in the page of `docs/` and the part of `llm-doc/` it belongs to, and in `README.md` if the table of topics changes.

Conventions of the existing code to copy: one exit per method (a result variable, one `return`), explicit comparisons (`=== true`, `=== false`, `!== null`), the key identifier as last argument with `null` by default, a setter that checks then returns `this`, a docblock that states the rule.

## What is internal

Not exported from `src/index.ts`, hence not reachable (`package.json` exports the root only):

| Internal | File |
|---|---|
| `TotpDefault`, `TotpTolerance`, `TotpBound` | `src/totp.enums.ts` |
| `getCompositeKey`, `getCounter`, `generateCode` (private methods) | `src/totp.ts:246-291` |
| `DEFAULT_ALGORITHM`, `BASE32_ALPHABET`, `BASE32_KEY`, `normalizeBase32`, `decodeBase32`, `encodeBase32` | `src/totp.ts:295-357` |

## Not extensible

| Element | Reason |
|---|---|
| steps after the current one | always one (`TotpTolerance.FutureSteps`); the window only reaches into the past |
| length | 6 to 10 digits: the truncated value, 31 bits, gives no more |
| algorithm | a digest of 20 bytes at least: md5 and the other 128-bit digests are refused |
| key format | Base32 only; no raw bytes, no hexadecimal |
| T0 of RFC 6238 | always 0 (the Unix epoch), as in the PHP |
| storage of the keys | in memory, in the instance; persisting them is the caller's job |
