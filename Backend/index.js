import { createApp } from './app.js';
import config from './config.js';
import { auth, db } from './src/firestore.js';
import { logger } from './src/logger.js';

// Listing one missing document proves the credentials and the database work, at the cost of one read
let lastPing = 0;
const ping = async () => {
    if (Date.now() - lastPing < 30_000) return;
    await Promise.race([
        db.collection('health').limit(1).get(),
        new Promise((_, reject) => { setTimeout(reject, 5000, new Error('Firestore timed out')).unref(); }),
    ]);
    lastPing = Date.now();
};

const server = createApp({ auth, ping }).listen(config.PORT, (err) => {
    if (err) throw err;
    logger.info({ port: server.address().port }, 'WeightMate API is running');
});

for (const signal of ['SIGTERM', 'SIGINT']) {
    process.once(signal, () => server.close(() => process.exit(0)));
}
