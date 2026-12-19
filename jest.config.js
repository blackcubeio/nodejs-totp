/**
 * The test suite of the class — the reference vectors of RFC 6238 and codes produced by blackcube/totp (PHP), no mock.
 *
 * The TypeScript is compiled to CommonJS for Jest (`tsconfig.spec.json`), the package itself by Rollup
 * (`tsconfig.json`).
 */
export default {
    moduleFileExtensions: ['js', 'json', 'ts'],
    rootDir: '.',
    roots: ['<rootDir>/src'],
    testRegex: '.*\\.spec\\.ts$',
    transform: {
        '^.+\\.ts$': ['ts-jest', { tsconfig: 'tsconfig.spec.json' }],
    },
    testEnvironment: 'node',
};
