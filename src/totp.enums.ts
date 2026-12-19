/** The settings of a `Totp` built without options — the defaults of blackcube/totp. The window is the number of past
 * steps accepted with the current one. */
export enum TotpDefault {
    Window = 1,
    Step = 30,
    Length = 6,
}

/** The steps accepted AFTER the current one, whatever the window: the code of the next step is what a clock running
 * ahead produces. The window only reaches into the past. */
export enum TotpTolerance {
    FutureSteps = 1,
}

/**
 * What a code can be computed with. RFC 4226 section 5.3 defines the truncation for six to eight digits; ten is where
 * the truncated value, 31 bits, stops giving digits. The truncation reads four bytes from an offset of 0 to 15: a
 * digest shorter than 20 bytes (md5) does not always hold them.
 */
export enum TotpBound {
    MinLength = 6,
    MaxLength = 10,
    MinDigestBytes = 20,
}
