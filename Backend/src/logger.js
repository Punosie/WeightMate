import { randomUUID } from 'node:crypto';
import pino from 'pino';
import pinoHttp from 'pino-http';
import config from '../config.js';

export const logger = pino({
    level: config.LOG_LEVEL,
    base: { service: 'weightmate-api' },
    transport: process.stdout.isTTY ? { target: 'pino-pretty', options: { ignore: 'pid,hostname,service', singleLine: true } } : undefined,
});

// Invite codes grant access, so they never reach the logs
const safePath = (url) => url.split('?')[0].replace(/(\/invites\/)[^/]+/, '$1:code');

/** Logs method, path, status and time. Never bodies, tokens or weights. */
export const httpLogger = pinoHttp({
    logger,
    genReqId: (req, res) => {
        const id = randomUUID();
        res.setHeader('X-Request-Id', id);
        return id;
    },
    customLogLevel: (req, res, err) => (err || res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info'),
    customSuccessMessage: (req, res, ms) => `${req.method} ${safePath(req.originalUrl)} ${res.statusCode} ${Math.round(ms)}ms`,
    customErrorMessage: (req, res) => `${req.method} ${safePath(req.originalUrl)} ${res.statusCode}`,
    serializers: {
        req: (req) => ({ id: req.id, method: req.method, url: safePath(req.url) }),
        res: (res) => ({ statusCode: res.statusCode }),
    },
});
