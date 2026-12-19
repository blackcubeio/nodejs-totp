import { Totp } from './totp';

/**
 * THE CONTRACT OF blackcube/totp — two references, neither built by the class under test: the vectors of RFC 6238,
 * Appendix B, and codes produced by the PHP class (`Blackcube\Totp\Totp`, devel of 2026-12-10) for what the RFC does
 * not cover: derived keys, six and ten digits, keys as they are typed, steps before 1970. No mock.
 */

/** The keys of the RFC, stated in ASCII, a longer one per algorithm — in Base32, as the tests of the PHP encode them. */
const RFC_KEYS: Record<string, string> = {
    sha1: 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ',
    sha256: 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZA',
    sha512: 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNA',
};

const RFC_VECTORS: [string, number, string][] = [
    ['sha1', 59, '94287082'],
    ['sha1', 1111111109, '07081804'],
    ['sha1', 1111111111, '14050471'],
    ['sha1', 1234567890, '89005924'],
    ['sha1', 2000000000, '69279037'],
    ['sha1', 20000000000, '65353130'],
    ['sha256', 59, '46119246'],
    ['sha256', 1111111109, '68084774'],
    ['sha256', 1111111111, '67062674'],
    ['sha256', 1234567890, '91819424'],
    ['sha256', 2000000000, '90698825'],
    ['sha256', 20000000000, '77737706'],
    ['sha512', 59, '90693936'],
    ['sha512', 1111111109, '25091201'],
    ['sha512', 1111111111, '99943326'],
    ['sha512', 1234567890, '93441116'],
    ['sha512', 2000000000, '38618901'],
    ['sha512', 20000000000, '47863826'],
];

/** What the PHP class answered: `(new Totp(window: 0, step, length, algorithm))->generate(key, derivationParam,
 * timestamp)`. */
const PHP_VECTORS = [
    {
        label: 'defaults, no derivation',
        step: 30,
        length: 6,
        algorithm: 'sha1',
        key: 'JBSWY3DPEHPK3PXP',
        derivationParam: null,
        timestamp: 1800000000,
        code: '309848',
    },
    {
        label: 'defaults, derivation',
        step: 30,
        length: 6,
        algorithm: 'sha1',
        key: 'JBSWY3DPEHPK3PXP',
        derivationParam: 'param1',
        timestamp: 1800000000,
        code: '565500',
    },
    {
        label: 'derivation of a captcha: half salt and number',
        step: 300,
        length: 6,
        algorithm: 'sha1',
        key: 'JBSWY3DPEHPK3PXP',
        derivationParam: 'a73b764d4192a32eeddd36b0cdb60074:751905',
        timestamp: 1800000000,
        code: '656775',
    },
    {
        label: 'sha256, eight digits, derivation',
        step: 60,
        length: 8,
        algorithm: 'sha256',
        key: 'JBSWY3DPEHPK3PXP',
        derivationParam: 'param2',
        timestamp: 1800000000,
        code: '30647828',
    },
    {
        label: 'sha512, ten digits',
        step: 30,
        length: 10,
        algorithm: 'sha512',
        key: 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ',
        derivationParam: null,
        timestamp: 1234567890,
        code: '1276671578',
    },
    {
        label: 'key typed with spaces, lower case and padding',
        step: 30,
        length: 6,
        algorithm: 'sha1',
        key: 'jbsw y3dp ehpk 3pxp=',
        derivationParam: null,
        timestamp: 1800000000,
        code: '309848',
    },
    {
        label: 'key whose last bits do not fill a byte',
        step: 30,
        length: 6,
        algorithm: 'sha1',
        key: 'JBSWY3DPEHPK3PX',
        derivationParam: null,
        timestamp: 1800000000,
        code: '087435',
    },
    {
        label: 'timestamp zero',
        step: 30,
        length: 6,
        algorithm: 'sha1',
        key: 'JBSWY3DPEHPK3PXP',
        derivationParam: null,
        timestamp: 0,
        code: '282760',
    },
    {
        label: 'negative counter',
        step: 30,
        length: 6,
        algorithm: 'sha1',
        key: 'JBSWY3DPEHPK3PXP',
        derivationParam: 'param1',
        timestamp: -1,
        code: '537409',
    },
];

describe('Totp', () => {
    it.each(RFC_VECTORS)('matches RFC 6238 Appendix B: %s at %i', (algorithm, timestamp, expectedCode) => {
        const totp = new Totp({ window: 0, step: 30, length: 8, algorithm });

        totp.setKey(RFC_KEYS[algorithm], 'rfc');

        expect(totp.generate(null, timestamp, 'rfc')).toBe(expectedCode);
        expect(totp.validate(expectedCode, null, timestamp, 'rfc')).toBe(true);
    });

    it.each(PHP_VECTORS)('gives the code of the PHP class: $label', (vector) => {
        const totp = new Totp({ window: 0, step: vector.step, length: vector.length, algorithm: vector.algorithm });

        totp.setKey(vector.key, 'reference');

        expect(totp.generate(vector.derivationParam, vector.timestamp, 'reference')).toBe(vector.code);
        expect(totp.validate(vector.code, vector.derivationParam, vector.timestamp, 'reference')).toBe(true);
    });

    it('validates a derived code with its derivation parameter only', () => {
        const totp = new Totp();

        totp.setKey('JBSWY3DPEHPK3PXP', 'test');

        const code = totp.generate('param1', 1800000000, 'test');

        expect(totp.validate(code, 'param1', 1800000000, 'test')).toBe(true);
        expect(totp.validate(code, 'param2', 1800000000, 'test')).toBe(false);
        expect(totp.validate(code, null, 1800000000, 'test')).toBe(false);
    });

    it('accepts one step before and one step after by default, no more', () => {
        const totp = new Totp();

        totp.setKey('JBSWY3DPEHPK3PXP', 'test');

        const code = totp.generate(null, 1800000000, 'test');

        expect(totp.validate(code, null, 1800000000 - 30, 'test')).toBe(true);
        expect(totp.validate(code, null, 1800000000 + 30, 'test')).toBe(true);
        expect(totp.validate(code, null, 1800000000 - 60, 'test')).toBe(false);
        expect(totp.validate(code, null, 1800000000 + 60, 'test')).toBe(false);
    });

    it('reaches into the past with the window, and one step ahead, no more', () => {
        const totp = new Totp({ window: 3, step: 30 });

        totp.setKey('JBSWY3DPEHPK3PXP', 'test');

        const code = totp.generate(null, 1800000000, 'test');

        expect(totp.validate(code, null, 1800000000, 'test')).toBe(true);
        expect(totp.validate(code, null, 1800000000 + 90, 'test')).toBe(true);
        expect(totp.validate(code, null, 1800000000 + 120, 'test')).toBe(false);
        expect(totp.validate(code, null, 1800000000 - 30, 'test')).toBe(true);
        expect(totp.validate(code, null, 1800000000 - 60, 'test')).toBe(false);
    });

    it('accepts the current step and the next one with a window of zero', () => {
        const totp = new Totp({ window: 0, step: 30 });

        totp.setKey('JBSWY3DPEHPK3PXP', 'test');

        const code = totp.generate(null, 1800000000, 'test');

        expect(totp.validate(code, null, 1800000000, 'test')).toBe(true);
        expect(totp.validate(code, null, 1800000000 - 30, 'test')).toBe(true);
        expect(totp.validate(code, null, 1800000000 + 30, 'test')).toBe(false);
        expect(totp.validate(code, null, 1800000000 - 60, 'test')).toBe(false);
    });

    it('ends a fifteen minute code within one step', () => {
        const totp = new Totp({ window: 30, step: 30 });

        totp.setKey('JBSWY3DPEHPK3PXP', 'test');

        const code = totp.generate(null, 1800000000, 'test');

        expect(totp.validate(code, null, 1800000000 + 900, 'test')).toBe(true);
        expect(totp.validate(code, null, 1800000000 + 929, 'test')).toBe(true);
        expect(totp.validate(code, null, 1800000000 + 930, 'test')).toBe(false);
    });

    it('keeps a five minute code alive with the step, not with the window', () => {
        const totp = new Totp({ window: 1, step: 300 });

        totp.setKey('JBSWY3DPEHPK3PXP', 'reset');

        const code = totp.generate(null, 1800000000, 'reset');

        expect(totp.validate(code, null, 1800000000 - 300, 'reset')).toBe(true);
        expect(totp.validate(code, null, 1800000000 + 300, 'reset')).toBe(true);
        expect(totp.validate(code, null, 1800000000 + 900, 'reset')).toBe(false);
    });

    it('validates at the first step, where the window reaches before 1970', () => {
        const totp = new Totp();

        totp.setKey('JBSWY3DPEHPK3PXP', 'test');

        expect(totp.validate('282760', null, 0, 'test')).toBe(true);
    });

    it('refuses a token that is not the code, whatever its length', () => {
        const totp = new Totp();

        totp.setKey('JBSWY3DPEHPK3PXP', 'test');

        expect(totp.validate('309849', null, 1800000000, 'test')).toBe(false);
        expect(totp.validate('30984', null, 1800000000, 'test')).toBe(false);
        expect(totp.validate('3098480', null, 1800000000, 'test')).toBe(false);
        expect(totp.validate('', null, 1800000000, 'test')).toBe(false);
    });

    it('generates and validates now when no timestamp is given', () => {
        const totp = new Totp();

        totp.setKey('JBSWY3DPEHPK3PXP', 'test');

        const code = totp.generate(null, null, 'test');

        expect(code).toMatch(/^[0-9]{6}$/);
        expect(totp.validate(code, null, null, 'test')).toBe(true);
        expect(totp.validate(code, null, Math.floor(Date.now() / 1000), 'test')).toBe(true);
    });

    it('generates a key of 160 bits in Base32, a new one each time, usable as it is', () => {
        const totp = new Totp();
        const firstKey = totp.generateKey();
        const secondKey = totp.generateKey();

        totp.setKey(firstKey, 'generated');

        expect(firstKey).toMatch(/^[A-Z2-7]{32}$/);
        expect(secondKey).not.toBe(firstKey);
        expect(totp.validate(totp.generate(null, 1800000000, 'generated'), null, 1800000000, 'generated')).toBe(true);
    });

    it('gives its length back', () => {
        const totp = new Totp({ length: 8 });

        expect(totp.getLength()).toBe(8);
        expect(new Totp().getLength()).toBe(6);
    });

    it('answers the common setting unless the key identifier has its own', () => {
        const totp = new Totp({ window: 1, step: 30, length: 6, algorithm: 'sha1' });

        totp.setWindow(30, 'captcha');
        totp.setStep(60, 'captcha');
        totp.setLength(8, 'captcha');
        totp.setAlgorithm('sha256', 'captcha');

        expect([totp.getWindow('captcha'), totp.getStep('captcha'), totp.getLength('captcha'), totp.getAlgorithm('captcha')]).toEqual([30, 60, 8, 'sha256']);
        expect([totp.getWindow('login'), totp.getStep('login'), totp.getLength('login'), totp.getAlgorithm('login')]).toEqual([1, 30, 6, 'sha1']);
        expect([totp.getWindow(), totp.getStep(), totp.getLength(), totp.getAlgorithm()]).toEqual([1, 30, 6, 'sha1']);
    });

    it('leaves the setting of a key identifier alone when the common one is set', () => {
        const totp = new Totp();

        totp.setWindow(30, 'captcha');
        totp.setWindow(5);

        expect(totp.getWindow()).toBe(5);
        expect(totp.getWindow('login')).toBe(5);
        expect(totp.getWindow('captcha')).toBe(30);
    });

    it('computes and validates a code with the settings of its key identifier', () => {
        const totp = new Totp();
        const tunedReference = new Totp({ window: 3, step: 300, length: 8, algorithm: 'sha256' });
        const plainReference = new Totp();

        totp.setKey('JBSWY3DPEHPK3PXP', 'plain');
        totp.setKey('JBSWY3DPEHPK3PXP', 'tuned');
        totp.setWindow(3, 'tuned');
        totp.setStep(300, 'tuned');
        totp.setLength(8, 'tuned');
        totp.setAlgorithm('sha256', 'tuned');
        tunedReference.setKey('JBSWY3DPEHPK3PXP', 'reference');
        plainReference.setKey('JBSWY3DPEHPK3PXP', 'reference');

        const tunedCode = totp.generate(null, 1800000000, 'tuned');
        const plainCode = totp.generate(null, 1800000000, 'plain');

        expect(totp.generate('param1', 1800000000, 'tuned')).toBe(tunedReference.generate('param1', 1800000000, 'reference'));
        expect(totp.generate('param1', 1800000000, 'plain')).toBe(plainReference.generate('param1', 1800000000, 'reference'));
        expect(totp.validate(tunedCode, null, 1800000000 + 900, 'tuned')).toBe(true);
        expect(totp.validate(tunedCode, null, 1800000000 + 1200, 'tuned')).toBe(false);
        expect(totp.validate(plainCode, null, 1800000000 + 30, 'plain')).toBe(true);
        expect(totp.validate(plainCode, null, 1800000000 + 60, 'plain')).toBe(false);
    });

    it('uses the common key when no identifier is given', () => {
        const totp = new Totp();

        totp.setKey('JBSWY3DPEHPK3PXP');
        totp.setKey('JBSWY3DPEHPK3PXP', 'named');

        const code = totp.generate(null, 1800000000);

        expect(code).toBe(totp.generate(null, 1800000000, 'named'));
        expect(totp.generate('param1', 1800000000)).toBe(totp.generate('param1', 1800000000, 'named'));
        expect(totp.validate(code, null, 1800000000)).toBe(true);
        expect(totp.validate(code, null, 1800000000 + 30)).toBe(true);
        expect(totp.validate(code, null, 1800000000 + 60)).toBe(false);
    });

    it('never lends the common key to an identifier that has none', () => {
        const totp = new Totp();

        totp.setKey('JBSWY3DPEHPK3PXP');

        expect(() => totp.generate(null, null, 'unknown')).toThrow("Key not found for identifier 'unknown'");
        expect(() => totp.validate('123456', null, null, 'unknown')).toThrow("Key not found for identifier 'unknown'");
    });

    it('refuses no identifier when no common key is set, and a common key that is empty or not Base32', () => {
        const totp = new Totp();

        totp.setKey('JBSWY3DPEHPK3PXP', 'named');

        expect(() => totp.generate()).toThrow('Common key not found');
        expect(() => totp.validate('123456')).toThrow('Common key not found');
        expect(() => totp.setKey('')).toThrow('Common key cannot be empty');
        expect(() => totp.setKey('!!!!')).toThrow('Common key is not a valid Base32 string');
    });

    it('chains its setters', () => {
        const totp = new Totp();
        const chained = totp
            .setKey('JBSWY3DPEHPK3PXP', 'captcha')
            .setWindow(30, 'captcha')
            .setStep(60, 'captcha')
            .setLength(8, 'captcha')
            .setAlgorithm('sha256', 'captcha');

        expect(chained).toBe(totp);
        expect([totp.getWindow('captcha'), totp.getStep('captcha'), totp.getLength('captcha'), totp.getAlgorithm('captcha')]).toEqual([30, 60, 8, 'sha256']);
        expect(totp.generate(null, null, 'captcha')).toHaveLength(8);
    });

    it('refuses a setting of a key identifier like a common one', () => {
        const totp = new Totp();

        expect(() => totp.setAlgorithm('md5', 'captcha')).toThrow('Hash algorithm "md5" gives 16 bytes, a code needs 20.');
        expect(() => totp.setWindow(-1, 'captcha')).toThrow('Window must be an integer, zero or more, got -1.');
        expect(totp.getWindow('captcha')).toBe(1);
    });

    it('refuses a key that is empty or not Base32, where it is set', () => {
        const totp = new Totp();

        expect(() => totp.setKey('', 'test')).toThrow("Key for identifier 'test' cannot be empty");
        expect(() => totp.setKey(' = ', 'test')).toThrow("Key for identifier 'test' cannot be empty");
        expect(() => totp.setKey('!!!!', 'test')).toThrow("Key for identifier 'test' is not a valid Base32 string");
        expect(() => totp.setKey('JBSWY3DP!!!EHPK3PXP', 'test')).toThrow("Key for identifier 'test' is not a valid Base32 string");
    });

    it('refuses a name no key was set under', () => {
        const totp = new Totp();

        expect(() => totp.generate(null, null, 'unknown')).toThrow("Key not found for identifier 'unknown'");
        expect(() => totp.validate('123456', null, null, 'unknown')).toThrow("Key not found for identifier 'unknown'");
    });

    it('refuses the settings out of range, in the constructor as in the setters', () => {
        const totp = new Totp();

        expect(() => totp.setWindow(-1)).toThrow('Window must be an integer, zero or more, got -1.');
        expect(() => totp.setWindow(1.5)).toThrow('Window must be an integer, zero or more, got 1.5.');
        expect(() => totp.setStep(0)).toThrow('Step must be an integer of at least one second, got 0.');
        expect(() => totp.setLength(5)).toThrow('Length must be an integer between 6 and 10 digits, got 5.');
        expect(() => totp.setLength(11)).toThrow('Length must be an integer between 6 and 10 digits, got 11.');
        expect(() => totp.setAlgorithm('nawak')).toThrow('Unknown hash algorithm "nawak".');
        expect(() => totp.setAlgorithm('md5')).toThrow('Hash algorithm "md5" gives 16 bytes, a code needs 20.');
        expect(() => new Totp({ window: -1 })).toThrow('Window must be an integer, zero or more, got -1.');
        expect(() => new Totp({ algorithm: 'nawak' })).toThrow('Unknown hash algorithm "nawak".');
    });

    it('keeps its settings when a setter refuses a value', () => {
        const totp = new Totp({ length: 8 });

        totp.setKey('JBSWY3DPEHPK3PXP', 'test');

        expect(() => totp.setLength(20)).toThrow();
        expect(totp.getLength()).toBe(8);
        expect(totp.generate(null, 1800000000, 'test')).toHaveLength(8);
    });
});
