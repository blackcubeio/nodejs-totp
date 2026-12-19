# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

## [1.0.0] - 2026-12-19

Initial release.

- `Totp`: time-based one-time passwords of RFC 6238 — `generate`, `validate`, `generateKey`; the settings `window`,
  `step`, `length`, `algorithm`, common or per key identifier.
- Keys: a common key and named keys, in Base32 as typed (spaces, lower case, padding); derived keys, HMAC(key,
  parameter), one code per user, form or challenge.
- The same codes as the PHP class `Blackcube\Totp\Totp` (`blackcube/totp`).
- Documentation: `docs/` for developers, `llm-doc/` for LLMs, shipped in the package.
- Tested against the vectors of RFC 6238 and codes produced by the PHP class, no mock. No dependency.
