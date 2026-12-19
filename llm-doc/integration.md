# totp — Integration

## Split

- Package: one class, `Totp`, that holds its keys and settings in memory. No configuration file, no I/O, no module-level state.
- Caller: builds the `Totp`, gives it its keys (from its configuration or its database), keeps the keys secret, and decides where a code is sent and when it is checked.

## Installation and import

```bash
npm install @blackcube/totp
```

```typescript
import { Totp, type ITotpOptions } from '@blackcube/totp';
```

- One entry point: the package root. `package.json:19-25` exports `.` only; a deep import (`@blackcube/totp/dist/…`) is not resolvable.
- ES module (`import`, `dist/index.es.js`) and CommonJS (`require`, `dist/index.cjs`) are both shipped, with declarations (`dist/types/index.d.ts`). The published archive holds `dist`, `docs`, `llm-doc` and `CHANGELOG.md` (`package.json:26-31`) plus what npm always adds (`package.json`, `README.md`, `LICENSE.md`).
- Node.js only: `node:crypto` is external to the bundle (`rollup.config.js`: `external: [/^node:/]`).

## NestJS

No module: a provider builds the instance with the key of the application.

```typescript
{
    provide: Totp,
    inject: [
        ConfigService,
    ],
    useFactory: (configService: ConfigService): Totp => {
        return new Totp({ step: 300 })
            .setKey(configService.getOrThrow<string>('totp.resetKey'), 'reset');
    },
}
```

## Build

| Script (`package.json:43-50`) | Does |
|---|---|
| `npm run build` | `prebuild` (`rimraf ./dist`, `tsc --emitDeclarationOnly`), then `rollup -c`: `dist/index.cjs`, `dist/index.es.js`, source maps, `dist/types/` |
| `npm run build:watch` | `rollup -cw` |
| `npm publish` | `prepublishOnly`: `npm run build` first, so the published `dist/` is built from the published `src/` |
| `npm test` | Jest, `ts-jest` with `tsconfig.spec.json` (`jest.config.js`) |

## Tests

- Spec: `src/totp.spec.ts` (1 suite, 50 tests on 2026-12-19). No database, no network, no environment variable, no mock. `tsconfig.json` excludes it from the build.
- Two references, neither built by the class under test:

| Reference | Cases |
|---|---|
| `RFC_VECTORS` — RFC 6238, Appendix B | 18 codes of 8 digits: `sha1`, `sha256`, `sha512` at 59, 1111111109, 1111111111, 1234567890, 2000000000, 20000000000 |
| `PHP_VECTORS` — `Blackcube\Totp\Totp` | 9 codes: defaults with and without derivation, a captcha derivation, `sha256` 8 digits derived, `sha512` 10 digits, a key typed with spaces, lower case and padding, a key whose last bits do not fill a byte, timestamp 0, timestamp -1 |

A reference code is a measurement, not an expectation written by hand: never edit one to make a test pass. A red test means the TypeScript differs from the PHP.
