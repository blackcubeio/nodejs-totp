# @blackcube/totp

Node.js port of totp (`blackcube/totp`, PHP): time-based one-time passwords of RFC 6238, with named keys and key
derivation. The same key, the same settings and the same timestamp give the same code in PHP and here.

No framework and no dependency: the class runs on `node:crypto`. It does not run in a browser — a TOTP key stays on
the server.

## Installation

```bash
npm install @blackcube/totp
```

## Usage

```typescript
import { Totp } from '@blackcube/totp';

const totp = new Totp();

totp.setKey('JBSWY3DPEHPK3PXP');

const code = totp.generate();        // six digits, valid for this step
const isValid = totp.validate(code); // true
```

One rule for every method: the value first, the key identifier last. Without an identifier, the method works on the
common value. A setter returns the `Totp`, so the calls chain.

```typescript
const totp = new Totp()
    .setKey('JBSWY3DPEHPK3PXP')            // common key
    .setKey('GEZDGNBVGY3TQOJQ', 'login')   // key of 'login'
    .setWindow(10, 'login');               // window of 'login' only

totp.generate();                           // code of the common key
totp.generate(null, null, 'login');        // code of the key of 'login'
totp.validate(code, null, null, 'login');
totp.generate(null, null, 'unknown');      // throws: 'unknown' has no key
```

The common key is the key used when no identifier is given. It is not a fallback: an identifier no key was set under
throws, it never borrows the common key.

| Option | Default | |
|---|---|---|
| `window` | `1` | the past steps accepted with the current one when a code is validated |
| `step` | `30` | the time a code lasts, in seconds |
| `length` | `6` | the number of digits of a code, 6 to 10 |
| `algorithm` | `'sha1'` | the hash algorithm, as `node:crypto` names it: `'sha1'`, `'sha256'`, `'sha512'` |

When a code is validated, it is accepted if it is the code of the current step, of one of the `window` steps before
it, or of the step after it. The step after is for a clock running ahead: one, never more, whatever the window.

A code stays valid from `window × step` to `(window + 1) × step` seconds, depending on where in its step it was
generated, and `window + 2` codes are valid at any time. For a code that has to stay valid fifteen minutes:

| Settings | A code is accepted for | Codes valid at any time |
|---|---|---|
| `{ step: 900, window: 1 }` | 15 to 30 minutes | 3 |
| `{ step: 300, window: 3 }` | 15 to 20 minutes | 5 |
| `{ step: 30, window: 30 }` | 15 minutes to 15 minutes 30 | 32 |

| | |
|---|---|
| `setKey(key, keyIdentifier?)` | the Base32 key of an identifier, or the common key; spaces, lower case and the `=` padding are accepted |
| `generate(derivationParam?, timestamp?, keyIdentifier?)` | the code of the key, now or at a timestamp in SECONDS |
| `validate(token, derivationParam?, timestamp?, keyIdentifier?)` | `true` when the token is the code of an accepted step, compared in constant time |
| `generateKey()` | a random key of 160 bits, in Base32 |
| `setWindow`, `setStep`, `setLength`, `setAlgorithm` `(value, keyIdentifier?)` | a setting of one key identifier, or the common one |
| `getWindow`, `getStep`, `getLength`, `getAlgorithm` `(keyIdentifier?)` | the setting of a key identifier, the common one when it has none of its own or when none is given |

The options of the constructor are the common settings: every key identifier uses them, unless a setter gave it its
own.

```typescript
const totp = new Totp({ window: 1 });   // common window

totp.setWindow(30, 'captcha');          // window of 'captcha' only
totp.setWindow(2);                      // common window

totp.getWindow('captcha');              // 30
totp.getWindow('login');                // 2, the common one
totp.getWindow();                       // 2, the common one
```

A setting out of range, a key that is empty or not Base32, an identifier no key was set under, no identifier when no
common key is set: an `Error` is thrown where the mistake is made.

## Derived keys

With a derivation parameter, the code is computed with HMAC(key, parameter) instead of the key: a code generated for
one parameter validates with no other. One key then serves many uses — one code per user, per form, per challenge.

```typescript
const code = totp.generate('user-42');

totp.validate(code, 'user-42'); // true
totp.validate(code, 'user-43'); // false
```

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

## Differences with the PHP

- The settings are an object (`new Totp({ step: 300 })`), where the PHP names its arguments.
- The key identifier is the last argument, given by position (`generate(null, null, 'login')`), where the PHP can
  name it (`generate(keyIdentifier: 'login')`).

As in the PHP, an algorithm whose digest is shorter than 20 bytes (md5) is refused: the truncation of RFC 4226 reads
bytes such a digest does not always hold.

## Scripts

```bash
npm run build   # dist/: CommonJS, ES module, declarations
npm test        # the vectors of RFC 6238 and codes produced by the PHP class, no mock
```
