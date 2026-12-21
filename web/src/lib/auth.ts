import { redirect } from "react-router";

/**
 * Client-side JWT checks. These mirror what the backend issues (backend/Api/Services/TokenService.cs)
 * and validates (backend/Api/Program.cs), so keep them in sync with Jwt:Issuer / Jwt:Audience there.
 *
 * NOTE: the browser cannot verify the signature (that needs the server's secret key, which must never
 * ship to the frontend). This only rejects tokens that are malformed, expired, or clearly not ours.
 * The backend's [Authorize] is still the real check; a forged token gets a 401 from the API, and
 * sendHTTPRequest then clears it and sends the user to /sign-in.
 */
const TOKEN_KEY = "token";
const EXPECTED_ISSUER = "TaskFlow";
const EXPECTED_AUDIENCE = "TaskFlow";
const EXPECTED_ALG = "HS256";
/** Treat tokens expiring within this many seconds as already expired, so a request doesn't fail mid-flight. */
const EXPIRY_MARGIN_SECONDS = 30;

export type TokenClaims = {
    sub: string;
    email: string;
    iss: string;
    aud: string | string[];
    exp: number;   // seconds since epoch
    nbf?: number;
};

function decodeBase64Url(part: string): unknown {
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "=");
    const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));   // TextDecoder handles non-ASCII emails
}

/** Returns the token's claims if it is well-formed, ours, and not expired; otherwise null. */
export function parseValidToken(token: string | null): TokenClaims | null {
    if (!token) return null;
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    try {
        const header = decodeBase64Url(parts[0]) as { alg?: unknown; typ?: unknown };
        const payload = decodeBase64Url(parts[1]) as Partial<Record<keyof TokenClaims, unknown>>;

        if (header.alg !== EXPECTED_ALG) return null;
        if (payload.iss !== EXPECTED_ISSUER) return null;

        const aud = payload.aud;
        const audOk = aud === EXPECTED_AUDIENCE || (Array.isArray(aud) && aud.includes(EXPECTED_AUDIENCE));
        if (!audOk) return null;

        if (typeof payload.sub !== "string" || payload.sub === "") return null;
        if (typeof payload.email !== "string" || payload.email === "") return null;

        const now = Date.now() / 1000;
        if (typeof payload.exp !== "number" || payload.exp - EXPIRY_MARGIN_SECONDS <= now) return null;
        if (payload.nbf !== undefined && (typeof payload.nbf !== "number" || payload.nbf > now + 60)) return null;

        return payload as TokenClaims;
    } catch {
        return null;   // bad base64 or bad JSON
    }
}

/** Claims of the stored token if it passes the checks; clears the stored token if it doesn't. */
export function getValidStoredToken(): TokenClaims | null {
    const token = localStorage.getItem(TOKEN_KEY);
    const claims = parseValidToken(token);
    if (token && !claims) localStorage.removeItem(TOKEN_KEY);
    return claims;
}

/** Route loader: lets the route render only with a valid token, otherwise redirects to /sign-in. */
export function requireAuth() {
    if (!getValidStoredToken()) {
        throw redirect("/sign-in");
    }
    return null;
}
