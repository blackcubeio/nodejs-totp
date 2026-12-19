# Installation

## npm

```bash
npm install @blackcube/totp
```

No dependency at run time: the class runs on `node:crypto` and `Buffer`, on Node.js. It does not run in a browser — a
TOTP key stays on the server.

## Import

```typescript
import { Totp, type ITotpOptions } from '@blackcube/totp';
```

- One entry point, the package root: a deep import (`@blackcube/totp/dist/…`) does not resolve.
- ES module (`dist/index.es.js`) and CommonJS (`dist/index.cjs`), with their declarations (`dist/types/`).
- One class, `Totp`, and the type of its options, `ITotpOptions`. No configuration file, no I/O: a `Totp` holds its
  keys and settings in memory.

## In a NestJS application

The class needs no module: a provider builds it with the key of the application, read from its configuration.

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

## Scripts

```bash
npm run build   # dist/: CommonJS, ES module, declarations
npm test        # the vectors of RFC 6238 and codes produced by the PHP class, no mock
```

## Tests

The tests need no database, no network and no environment variable. They take two references, neither built by the
class under test:

| Reference | Cases |
|---|---|
| RFC 6238, Appendix B | 18 codes of eight digits: SHA-1, SHA-256 and SHA-512 at six timestamps, up to the year 2603 |
| the PHP class `Blackcube\Totp\Totp` | 9 codes for what the RFC does not cover: derived keys, six, eight and ten digits, keys as they are typed, the timestamp zero and a step before 1970 |

The other tests check the rules: the window, the next step, the named keys, the settings of a key identifier, what
is refused. A reference code is a measurement: it is never edited to make a test pass. A red test means the
TypeScript differs from the PHP.
