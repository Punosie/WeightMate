import express from 'express';
import * as http from '../schemas/http.js';
import * as groups from '../services/groups.js';
import { requireProfile } from '../services/users.js';
import { route } from '../validate.js';

/** The preview is public so people see what they are joining before they sign in. The code itself is the secret. */
export default (signedIn) => {
    const router = express.Router();
    router.get('/:code', route({ params: http.codeParams }, ({ code }) => groups.previewLink(code)));
    router.post('/:code/join', signedIn, route({ params: http.codeParams, body: http.share }, async ({ code, body }, { user }) => {
        await requireProfile(user.uid);
        return groups.joinByCode(user.uid, code, body.share);
    }));
    return router;
};
