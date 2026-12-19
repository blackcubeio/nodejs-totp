import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { TotpBound, TotpDefault, TotpTolerance } from './totp.enums';
import type { ITotpOptions } from './totp.interfaces';

/**
 * TIME-BASED ONE-TIME PASSWORDS of RFC 6238 — the port of `Totp` (`blackcube/totp`, `src/Totp.php`): the same keys,
 * the same settings and the same timestamp give the same code in PHP and here.
 *
 * ONE RULE FOR EVERY METHOD: the value first, the key identifier last. Without an identifier, the method works on
 * the common value. A setter returns the `Totp`: the calls chain.
 *
 * The keys are NAMED: `setKey(key, 'login')` once, then `generate(null, null, 'login')` and
 * `validate(token, null, null, 'login')`. `setKey(key)` sets the COMMON key, the one `generate()` and
 * `validate(token)` use. It is not a fallback: an identifier no key was set under throws, it never borrows the
 * common key. A key can be DERIVED for one use: with a derivation parameter, the code is computed with
 * HMAC(key, parameter) instead of the key — a code generated for one parameter validates with no other.
 *
 * The four settings (window, step, length, algorithm) are COMMON to every key identifier, unless a setter gave one
 * its own: `setWindow(10, 'login')` changes the window of `'login'` and of nothing else, `setWindow(10)` the common
 * one. A getter called with a key identifier answers its own setting, or the common one; called with none, the
 * common one.
 *
 * The window is the number of PAST steps accepted with the current one. A code stays valid from window × step to
 * (window + 1) × step seconds, depending on where in its step it was generated. One step ahead is accepted too, never
 * more, for a clock running ahead: window + 2 codes are valid at any time.
 *
 * A code that has to stay valid longer is a longer step or a wider window. Fifteen minutes is step 900 and window 1
 * (15 to 30 minutes, three codes) or step 30 and window 30 (15 minutes to 15 minutes 30, thirty-two codes).
 *
 * Timestamps are in SECONDS, as in the PHP — not the milliseconds of `Date.now()`.
 */
export class Totp {
    private window: number = TotpDefault.Window;

    private step: number = TotpDefault.Step;

    private length: number = TotpDefault.Length;

    private algorithm: string = DEFAULT_ALGORITHM;

    private key: string | null = null;

    private readonly keys = new Map<string, string>();

    private readonly windows = new Map<string, number>();

    private readonly steps = new Map<string, number>();

    private readonly lengths = new Map<string, number>();

    private readonly algorithms = new Map<string, string>();

    /** The options are the COMMON settings. A setting out of range throws, here as in its setter. */
    constructor(options: ITotpOptions = {}) {
        this.setWindow(options.window ?? TotpDefault.Window);
        this.setStep(options.step ?? TotpDefault.Step);
        this.setLength(options.length ?? TotpDefault.Length);
        this.setAlgorithm(options.algorithm ?? DEFAULT_ALGORITHM);
    }

    /** The past steps accepted with the current one: of a key identifier, or the common ones without one. A negative
     * window would leave the current step out: `validate` would answer `false` to the tokens it has just produced.
     * It throws. */
    setWindow(window: number, keyIdentifier: string | null = null): this {
        if (Number.isInteger(window) === false || window < 0) {
            throw new Error(`Window must be an integer, zero or more, got ${window}.`);
        }

        if (keyIdentifier === null) {
            this.window = window;
        } else {
            this.windows.set(keyIdentifier, window);
        }

        return this;
    }

    /** The window of a key identifier, the common one when it has none of its own or when no identifier is given. */
    getWindow(keyIdentifier: string | null = null): number {
        let window = this.window;

        if (keyIdentifier !== null) {
            window = this.windows.get(keyIdentifier) ?? this.window;
        }

        return window;
    }

    /** The time a step lasts, in seconds: of a key identifier, or the common one without one. */
    setStep(step: number, keyIdentifier: string | null = null): this {
        if (Number.isInteger(step) === false || step < 1) {
            throw new Error(`Step must be an integer of at least one second, got ${step}.`);
        }

        if (keyIdentifier === null) {
            this.step = step;
        } else {
            this.steps.set(keyIdentifier, step);
        }

        return this;
    }

    /** The step of a key identifier, the common one when it has none of its own or when no identifier is given. */
    getStep(keyIdentifier: string | null = null): number {
        let step = this.step;

        if (keyIdentifier !== null) {
            step = this.steps.get(keyIdentifier) ?? this.step;
        }

        return step;
    }

    /** The number of digits of a code: of a key identifier, or the common one without one. */
    setLength(length: number, keyIdentifier: string | null = null): this {
        if (Number.isInteger(length) === false || length < TotpBound.MinLength || length > TotpBound.MaxLength) {
            throw new Error(`Length must be an integer between ${TotpBound.MinLength} and ${TotpBound.MaxLength} digits, got ${length}.`);
        }

        if (keyIdentifier === null) {
            this.length = length;
        } else {
            this.lengths.set(keyIdentifier, length);
        }

        return this;
    }

    /** The length of a key identifier, the common one when it has none of its own or when no identifier is given. */
    getLength(keyIdentifier: string | null = null): number {
        let length = this.length;

        if (keyIdentifier !== null) {
            length = this.lengths.get(keyIdentifier) ?? this.length;
        }

        return length;
    }

    /**
     * The hash algorithm, as `node:crypto` names it: of a key identifier, or the common one without one. It is tried
     * HERE rather than when a code is computed: a name `createHmac` does not know throws, and so does an algorithm
     * whose digest is too short for the truncation (md5) — the code would be computed with bytes that are not there.
     */
    setAlgorithm(algorithm: string, keyIdentifier: string | null = null): this {
        let digestBytes = 0;

        try {
            digestBytes = createHmac(algorithm, 'probe').digest().length;
        } catch (error: unknown) {
            throw new Error(`Unknown hash algorithm "${algorithm}".`);
        }
        if (digestBytes < TotpBound.MinDigestBytes) {
            throw new Error(`Hash algorithm "${algorithm}" gives ${digestBytes} bytes, a code needs ${TotpBound.MinDigestBytes}.`);
        }

        if (keyIdentifier === null) {
            this.algorithm = algorithm;
        } else {
            this.algorithms.set(keyIdentifier, algorithm);
        }

        return this;
    }

    /** The algorithm of a key identifier, the common one when it has none of its own or when no identifier is given. */
    getAlgorithm(keyIdentifier: string | null = null): string {
        let algorithm = this.algorithm;

        if (keyIdentifier !== null) {
            algorithm = this.algorithms.get(keyIdentifier) ?? this.algorithm;
        }

        return algorithm;
    }

    /**
     * The key of an identifier, or the common key without one. The key is Base32, as typed or as an authenticator app
     * displays it: spaces, lower case and the `=` padding are accepted. It is checked HERE rather than when it is
     * used: an empty key, or one that holds a character outside the alphabet, throws.
     */
    setKey(key: string, keyIdentifier: string | null = null): this {
        const normalizedKey = normalizeBase32(key);
        const keyLabel = keyIdentifier === null ? 'Common key' : `Key for identifier '${keyIdentifier}'`;

        if (normalizedKey === '') {
            throw new Error(`${keyLabel} cannot be empty`);
        }
        if (BASE32_KEY.test(normalizedKey) === false) {
            throw new Error(`${keyLabel} is not a valid Base32 string`);
        }

        if (keyIdentifier === null) {
            this.key = normalizedKey;
        } else {
            this.keys.set(keyIdentifier, normalizedKey);
        }

        return this;
    }

    /** The code of the key of an identifier, of the common key without one — derived when a parameter is given — now,
     * or at a timestamp in seconds. An identifier no key was set under throws, and so does no identifier when no
     * common key is set. */
    generate(derivationParam: string | null = null, timestamp: number | null = null, keyIdentifier: string | null = null): string {
        const algorithm = this.getAlgorithm(keyIdentifier);
        const key = this.getCompositeKey(keyIdentifier, derivationParam);
        const counter = this.getCounter(timestamp, this.getStep(keyIdentifier));

        return this.generateCode(key, counter, this.getLength(keyIdentifier), algorithm);
    }

    /**
     * `true` when the token is the code of the current step, of one of the `window` steps before it, or of the step
     * after it. Every accepted step is walked even once a match is found, and each candidate is compared in constant
     * time: neither the answer nor the time taken to reach it tells which step the token sat in. An identifier no key
     * was set under throws, and so does no identifier when no common key is set.
     */
    validate(token: string, derivationParam: string | null = null, timestamp: number | null = null, keyIdentifier: string | null = null): boolean {
        const algorithm = this.getAlgorithm(keyIdentifier);
        const length = this.getLength(keyIdentifier);
        const window = this.getWindow(keyIdentifier);
        const key = this.getCompositeKey(keyIdentifier, derivationParam);
        const currentCounter = this.getCounter(timestamp, this.getStep(keyIdentifier));
        const receivedToken = Buffer.from(token);
        let valid = false;

        for (let stepOffset = -window; stepOffset <= TotpTolerance.FutureSteps; stepOffset += 1) {
            const candidate = Buffer.from(this.generateCode(key, currentCounter + stepOffset, length, algorithm));

            if (candidate.length === receivedToken.length && timingSafeEqual(candidate, receivedToken) === true) {
                valid = true;
            }
        }

        return valid;
    }

    /** A random key of 160 bits, in Base32. */
    generateKey(): string {
        return encodeBase32(randomBytes(20));
    }

    /** The bytes a code is computed with: the key, or HMAC(key, parameter) when a derivation parameter is given. */
    private getCompositeKey(keyIdentifier: string | null, derivationParam: string | null): Buffer {
        const encodedKey = keyIdentifier === null ? this.key : this.keys.get(keyIdentifier) ?? null;

        if (encodedKey === null && keyIdentifier === null) {
            throw new Error('Common key not found');
        }
        if (encodedKey === null) {
            throw new Error(`Key not found for identifier '${keyIdentifier}'`);
        }

        let key: Buffer = decodeBase32(encodedKey);

        if (derivationParam !== null) {
            key = createHmac(this.getAlgorithm(keyIdentifier), key).update(derivationParam).digest();
        }

        return key;
    }

    /** The number of the step a timestamp, in seconds, falls in, for steps of that many seconds. */
    private getCounter(timestamp: number | null, step: number): number {
        const seconds = timestamp ?? Math.floor(Date.now() / 1000);

        return Math.floor(seconds / step);
    }

    /**
     * The code of a step (RFC 4226 section 5.3): the HMAC of the counter, on eight bytes, big endian; four bytes read
     * at the offset its last nibble gives, the first bit masked; the last digits of that number. The counter is
     * written SIGNED, as the `pack('J')` of the PHP writes it: a step before 1970 does not throw.
     */
    private generateCode(key: Buffer, counter: number, length: number, algorithm: string): string {
        const counterBuffer = Buffer.alloc(8);

        counterBuffer.writeBigInt64BE(BigInt(counter));

        const digest = createHmac(algorithm, key).update(counterBuffer).digest();
        const offset = digest[digest.length - 1] & 0xf;
        const truncated = ((digest[offset] & 0x7f) << 24)
            | (digest[offset + 1] << 16)
            | (digest[offset + 2] << 8)
            | digest[offset + 3];
        const code = truncated % (10 ** length);

        return String(code).padStart(length, '0');
    }
}

/** The algorithm of an authenticator app, and of blackcube/totp. */
const DEFAULT_ALGORITHM = 'sha1';

/** The Base32 alphabet of RFC 4648, without its padding. */
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

/** A key once normalized: nothing but the alphabet. */
const BASE32_KEY = /^[A-Z2-7]+$/;

/** A Base32 string in its canonical form: upper case, unspaced, unpadded. Spaces are what an authenticator app shows
 * to make a key readable, and `=` is the padding of RFC 4648: both are dropped rather than refused. */
function normalizeBase32(encoded: string): string {
    return encoded.replace(/\s+/g, '').toUpperCase().replace(/=+$/, '');
}

/** The bytes of a Base32 string; the last bits that do not fill a byte are dropped. A character outside the alphabet
 * throws: skipped, it would silently change the key. */
function decodeBase32(encoded: string): Buffer {
    const normalized = normalizeBase32(encoded);
    const bytes: number[] = [];
    let bits = 0;
    let value = 0;

    for (let index = 0; index < normalized.length; index += 1) {
        const charValue = BASE32_ALPHABET.indexOf(normalized[index]);

        if (charValue === -1) {
            throw new Error(`Invalid Base32 character "${normalized[index]}" at offset ${index}.`);
        }

        value = (value << 5) | charValue;
        bits += 5;

        if (bits >= 8) {
            bytes.push((value >>> (bits - 8)) & 0xff);
            bits -= 8;
        }
    }

    return Buffer.from(bytes);
}

/** Bytes written in Base32, without padding. */
function encodeBase32(buffer: Buffer): string {
    let encoded = '';
    let bits = 0;
    let value = 0;

    for (let index = 0; index < buffer.length; index += 1) {
        value = (value << 8) | buffer[index];
        bits += 8;

        while (bits >= 5) {
            encoded += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
            bits -= 5;
        }
    }

    if (bits > 0) {
        encoded += BASE32_ALPHABET[(value << (5 - bits)) & 31];
    }

    return encoded;
}
