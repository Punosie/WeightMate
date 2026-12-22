import { ApiError } from './errors.js';

/** Accepts only a valid Firebase ID token. Everything after this trusts req.user, never ids sent by the client. */
export const requireUser = (firebaseAuth) => async (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    const token = /^Bearer (\S+)$/.exec(req.headers.authorization ?? '')?.[1];
    let claims;
    try {
        if (!token) throw new Error('No token');
        claims = await firebaseAuth.verifyIdToken(token);
    } catch (err) {
        req.log.info({ reason: err.code ?? err.message }, 'Rejected sign-in token');
        throw new ApiError(401, 'signed_out', 'Please sign in again');
    }
    req.user = { uid: claims.uid, email: claims.email_verified ? claims.email : null };
    next();
};
