import { z } from 'zod';

// Local development reads .env; on Render the variables are injected directly
try {
    process.loadEnvFile(new URL('.env', import.meta.url));
} catch {
    // no .env file
}

const list = z.string().transform((s) => s.split(',').map((v) => v.trim()).filter(Boolean));

const schema = z.object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(0).default(5000),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'silent']).default('info'),
    CORS_ORIGINS: list.default(['http://localhost:5173', 'http://localhost:4173']),
    // Preview deployments, e.g. ^https://weight-mate-[a-z0-9-]+-shubhabha[.]vercel[.]app$
    CORS_ORIGIN_REGEX: z.string().optional().transform((s) => (s ? new RegExp(s) : null)),
    IP_REQUESTS_PER_MINUTE: z.coerce.number().int().positive().default(300),
    USER_REQUESTS_PER_MINUTE: z.coerce.number().int().positive().default(120),
    FIREBASE_PROJECT_ID: z.string().min(1).default('demo-weightmate'),
    // The service account file's JSON, on one line. Only needed outside the emulators.
    FIREBASE_SERVICE_ACCOUNT: z.string().optional().transform((text, ctx) => {
        if (!text) return null;
        try {
            const { project_id: projectId, client_email: clientEmail, private_key: privateKey } = JSON.parse(text);
            if (projectId && clientEmail && privateKey) return { projectId, clientEmail, privateKey };
        } catch {
            // reported below without echoing the value
        }
        ctx.addIssue({ code: 'custom', message: 'must be the JSON of a Firebase service account' });
        return z.NEVER;
    }),
    FIRESTORE_EMULATOR_HOST: z.string().optional(),
    FIREBASE_AUTH_EMULATOR_HOST: z.string().optional(),
}).superRefine((env, ctx) => {
    if (env.NODE_ENV !== 'production') return;
    // The auth emulator accepts unsigned tokens, so it must never be reachable from production
    for (const key of ['FIRESTORE_EMULATOR_HOST', 'FIREBASE_AUTH_EMULATOR_HOST']) {
        if (env[key]) ctx.addIssue({ code: 'custom', path: [key], message: 'must not be set in production' });
    }
    if (!env.FIREBASE_SERVICE_ACCOUNT) {
        ctx.addIssue({ code: 'custom', path: ['FIREBASE_SERVICE_ACCOUNT'], message: 'is required in production' });
    }
});

export const parseConfig = (env) => {
    const result = schema.safeParse(env);
    if (result.success) return result.data;
    const problems = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid configuration. ${problems}`);
};

export default parseConfig(process.env);
