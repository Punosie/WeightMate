import compression from 'compression';
import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import config from './config.js';
import { requireUser } from './src/auth.js';
import { ApiError } from './src/errors.js';
import { httpLogger } from './src/logger.js';
import groups from './src/routes/groups.js';
import invites from './src/routes/invites.js';
import me from './src/routes/me.js';

const limiter = (limit, options) => rateLimit({
    windowMs: 60_000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res) => res.status(429).json({ error: { code: 'slow_down', message: 'Too many requests. Wait a minute and try again.' } }),
    ...options,
});

export const createApp = ({ auth, ping, limits = config }) => {
    const app = express();
    app.disable('x-powered-by');
    // Render terminates TLS in front of the app
    app.set('trust proxy', 1);

    app.use(httpLogger);
    app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
    app.use(cors({
        origin: (origin, done) => done(null, !origin || config.CORS_ORIGINS.includes(origin) || Boolean(config.CORS_ORIGIN_REGEX?.test(origin))),
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
        allowedHeaders: ['Authorization', 'Content-Type'],
        maxAge: 86400,
    }));
    app.use(compression());

    app.get('/', (req, res) => res.json({ name: 'WeightMate API', docs: 'https://github.com/Punosie/WeightMate/tree/main/Backend' }));
    app.get('/health', async (req, res) => {
        const up = await ping().then(() => true, () => false);
        res.set('Cache-Control', 'no-store').status(up ? 200 : 503).json({ status: up ? 'ok' : 'degraded' });
    });

    const signedIn = [requireUser(auth), limiter(limits.USER_REQUESTS_PER_MINUTE, { keyGenerator: (req) => req.user.uid })];
    app.use('/api', limiter(limits.IP_REQUESTS_PER_MINUTE));
    // Sign-in is checked before any body is read. Only a CSV import may be large.
    app.use('/api/v1/me', signedIn);
    app.use('/api/v1/groups', signedIn);
    app.use('/api/v1/me/weights/import', express.json({ limit: '600kb' }));
    app.use('/api', express.json({ limit: '20kb' }));
    app.use('/api/v1/me', me);
    app.use('/api/v1/groups', groups);
    app.use('/api/v1/invites', invites(signedIn));

    app.use(() => { throw new ApiError(404, 'not_found', 'This address does not exist'); });

    app.use((err, req, res, next) => {
        if (res.headersSent) return next(err);
        res.set('Cache-Control', 'no-store');
        if (err instanceof ApiError) {
            return res.status(err.status).json({ error: { code: err.code, message: err.message, ...(err.fields && { fields: err.fields }) } });
        }
        // Errors from Express itself: broken JSON, body too large, malformed address
        if (err.status >= 400 && err.status < 500) {
            return res.status(err.status).json({ error: { code: 'invalid', message: 'The request could not be read' } });
        }
        // Zod errors list field names and rules, never the stored values
        req.log.error(err.name === 'ZodError' ? { issues: err.issues.map((i) => ({ path: i.path.length, code: i.code })) } : { err }, 'Unhandled error');
        res.status(500).json({ error: { code: 'server', message: 'Something went wrong on our side. Please try again.' } });
    });

    return app;
};
