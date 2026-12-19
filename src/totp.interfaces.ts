/** The COMMON settings of a `Totp`: every key identifier uses them, unless a setter gave it its own. Everything has a
 * default: `{}` is the TOTP of an authenticator app. */
export interface ITotpOptions {
    /** The past steps accepted with the current one when a code is validated: 1 by default. One step ahead is
     * accepted too, never more. A code stays valid from `window × step` to `(window + 1) × step` seconds. */
    window?: number;
    /** The time a code lasts, in seconds: 30 by default. */
    step?: number;
    /** The number of digits of a code, 6 to 10: 6 by default. */
    length?: number;
    /** The hash algorithm, as `node:crypto` names it: `'sha1'` by default, `'sha256'`, `'sha512'`. */
    algorithm?: string;
}
