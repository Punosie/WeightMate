import express from 'express';
import * as http from '../schemas/http.js';
import * as groups from '../services/groups.js';
import { requireProfile } from '../services/users.js';
import { route } from '../validate.js';

const router = express.Router();
const params = http.groupParams;

router.get('/', route({}, (_, { user }) => groups.listGroups(user.uid)));
router.post('/', route({ body: http.createGroup }, async ({ body }, { user }) => {
    await requireProfile(user.uid);
    return groups.createGroup(user.uid, body);
}, 201));
router.get('/:groupId', route({ params }, ({ groupId }, { user }) => groups.getGroup(user.uid, groupId)));
router.patch('/:groupId', route({ params, body: http.updateGroup }, ({ groupId, body }, { user }) => groups.updateGroup(user.uid, groupId, body)));
router.delete('/:groupId', route({ params }, ({ groupId }, { user }) => groups.deleteGroup(user.uid, groupId)));

router.put('/:groupId/goal', route({ params, body: http.groupGoal }, ({ groupId, body }, { user }) => groups.setGoal(user.uid, groupId, body)));
router.delete('/:groupId/goal', route({ params }, ({ groupId }, { user }) => groups.setGoal(user.uid, groupId, null)));
router.put('/:groupId/share', route({ params, body: http.share }, ({ groupId, body }, { user }) => groups.setShare(user.uid, groupId, body)));
router.put('/:groupId/owner', route({ params, body: http.transferGroup }, ({ groupId, body }, { user }) => groups.transferGroup(user.uid, groupId, body)));
router.delete('/:groupId/members/:uid', route({ params: http.memberParams }, ({ groupId, uid }, { user }) => groups.removeMember(user.uid, groupId, uid)));

router.get('/:groupId/invites', route({ params }, ({ groupId }, { user }) => groups.listInvites(user.uid, groupId)));
router.post('/:groupId/invites', route({ params, body: http.createInvite }, ({ groupId, body }, { user }) => groups.createInvite(user.uid, groupId, body), 201));
router.delete('/:groupId/invites/:inviteId', route({ params: http.groupInviteParams }, ({ groupId, inviteId }, { user }) => groups.revokeInvite(user.uid, groupId, inviteId)));

router.put('/:groupId/events/:eventId/cheer', route({ params: http.eventParams, body: http.cheer }, ({ groupId, eventId, body }, { user }) => groups.cheer(user.uid, groupId, eventId, body.cheer)));

export default router;
