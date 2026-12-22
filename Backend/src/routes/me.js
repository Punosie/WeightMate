import express from 'express';
import * as http from '../schemas/http.js';
import * as users from '../services/users.js';
import * as groups from '../services/groups.js';
import { route } from '../validate.js';

const router = express.Router();

router.get('/', route({}, async (_, { user }) => {
    const [profile, invites] = await Promise.all([users.getUser(user.uid), groups.invitesFor(user.email)]);
    return { user: profile, invites };
}));
router.post('/', route({ body: http.createProfile }, async ({ body }, { user }) => ({ user: await users.createUser(user.uid, body) }), 201));
router.patch('/', route({ body: http.updateProfile }, async ({ body }, { user }) => ({ user: await users.updateUser(user.uid, body) })));
router.delete('/', route({}, async (_, { user }) => { await users.deleteUser(user.uid); }));
router.get('/export', route({}, (_, { user }) => users.exportAll(user.uid)));

router.get('/weights', route({}, (_, { user }) => users.listWeights(user.uid)));
router.post('/weights/import', route({ body: http.importWeights }, ({ body }, { user }) => users.importWeights(user.uid, body.entries)));
router.put('/weights/:date', route({ params: http.dayParam, body: http.saveWeight }, ({ date, body }, { user }) => users.saveWeight(user.uid, date, body)));
router.delete('/weights/:date', route({ params: http.dayParam }, ({ date }, { user }) => users.deleteWeight(user.uid, date)));

router.post('/invites/:inviteId/accept', route({ params: http.inviteParams, body: http.share }, async ({ inviteId, body }, { user }) => {
    await users.requireProfile(user.uid);
    return groups.acceptInvite(user, inviteId, body.share);
}));
router.delete('/invites/:inviteId', route({ params: http.inviteParams }, ({ inviteId }, { user }) => groups.declineInvite(user, inviteId)));

export default router;
