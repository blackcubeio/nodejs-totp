# @blackcube/totp

Time-based one-time passwords of RFC 6238, with named keys and key derivation: the Node.js port of `blackcube/totp`.
The same key, the same settings and the same timestamp give the same code in PHP and here. No framework and no
dependency: the class runs on `node:crypto`, on the server — a TOTP key never goes to a browser.

Documentation: [docs/](docs/index.md) for developers, [llm-doc/](llm-doc/index.md) for LLMs — both shipped in the
package.

## Installation

```bash
npm install @blackcube/totp
```

## Usage

```typescript
import { Totp } from '@blackcube/totp';

const totp = new Totp()
    .setKey('JBSWY3DPEHPK3PXP')               // common key
    .setKey('GEZDGNBVGY3TQOJQ', 'login');     // key of 'login'

const code = totp.generate();                 // six digits, valid for this step
totp.validate(code);                          // true
totp.generate(null, null, 'login');           // the code of the key of 'login'
totp.generate('user-42');                     // a code derived for 'user-42', valid for no other parameter
```

| Topic | | |
|---|---|---|
| Codes | `generate`, `validate`; the settings `window`, `step`, `length`, `algorithm` | [docs/codes.md](docs/codes.md) |
| Keys | `setKey`, the common key, named keys, derived keys, `generateKey` | [docs/keys.md](docs/keys.md) |

## Related packages

| Package | |
|---|---|
| [`blackcube/totp`](https://packagist.org/packages/blackcube/totp) ([GitHub](https://github.com/blackcubeio/totp)) | the PHP original |
| [`blackcube-totp`](https://crates.io/crates/blackcube-totp) ([GitHub](https://github.com/blackcubeio/rust-totp)) | the port for Rust |

## Tests

`npm test`: the vectors of RFC 6238 and codes produced by the PHP class, no mock. See
[docs/installation.md](docs/installation.md).

## License

BSD-3-Clause, see [LICENSE.md](LICENSE.md).
