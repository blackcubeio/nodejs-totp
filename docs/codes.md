# Codes

## Generating and validating

```typescript
const totp = new Totp().setKey('JBSWY3DPEHPK3PXP');

const code = totp.generate();            // the code of the current step
totp.validate(code);                     // true
totp.generate(null, 1800000000);         // the code at a timestamp, in SECONDS
totp.validate(code, null, 1800000000);
```

| Method | Returns |
|---|---|
| `generate(derivationParam?, timestamp?, keyIdentifier?)` | the code of the key, now or at a timestamp in seconds, as a string of digits padded with zeros |
| `validate(token, derivationParam?, timestamp?, keyIdentifier?)` | `true` when the token is the code of an accepted step |

`validate` walks every accepted step even once a match is found, and compares each candidate in constant time: neither
the answer nor the time it takes tells which step the token sat in. A token of another length is refused.

The derivation parameter and the key identifier are described in [keys.md](keys.md).

## Settings

| Option | Default | |
|---|---|---|
| `window` | `1` | the past steps accepted with the current one when a code is validated; an integer, zero or more |
| `step` | `30` | the time a code lasts, in seconds; an integer, one or more |
| `length` | `6` | the number of digits of a code, 6 to 10 |
| `algorithm` | `'sha1'` | the hash algorithm, as `node:crypto` names it: `'sha1'`, `'sha256'`, `'sha512'` |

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

| Method | |
|---|---|
| `setWindow`, `setStep`, `setLength`, `setAlgorithm` `(value, keyIdentifier?)` | the setting of one key identifier, or the common one; returns the `Totp` |
| `getWindow`, `getStep`, `getLength`, `getAlgorithm` `(keyIdentifier?)` | the setting of a key identifier, the common one when it has none of its own or when none is given |

A setting out of range throws, in the constructor as in the setter, and the `Totp` keeps the setting it had. An
algorithm is tried when it is set: a name `node:crypto` does not know throws, and so does an algorithm whose digest is
shorter than 20 bytes (md5), whose bytes the truncation of RFC 4226 cannot always read.

## How long a code lasts

A code is accepted if it is the code of the current step, of one of the `window` steps before it, or of the step
after it. The step after is for a clock running ahead: one, never more, whatever the window.

A code stays valid from `window × step` to `(window + 1) × step` seconds, depending on where in its step it was
generated, and `window + 2` codes are valid at any time. A code that has to stay valid longer is a longer step or a
wider window. For fifteen minutes:

| Settings | A code is accepted for | Codes valid at any time |
|---|---|---|
| `{ step: 900, window: 1 }` | 15 to 30 minutes | 3 |
| `{ step: 300, window: 3 }` | 15 to 20 minutes | 5 |
| `{ step: 30, window: 30 }` | 15 minutes to 15 minutes 30 | 32 |

With `window: 0`, the current step and the next one are accepted: a code lasts from zero to one step.

## Differences with the PHP

- The settings are an object (`new Totp({ step: 300 })`), where the PHP names its arguments (`new Totp(step: 300)`).
- The key identifier is the last argument, given by position (`generate(null, null, 'login')`), where the PHP can
  name it (`generate(keyIdentifier: 'login')`).
- A refused value throws an `Error`, where the PHP throws an `InvalidArgumentException`.

The codes are the same: the counter is written on eight signed bytes, as the `pack('J')` of the PHP writes it, so a
step before 1970 gives the code the PHP gives.
