import * as r from "../schemas/responses.js";

export const API_URL = (import.meta.env?.VITE_API_URL ?? "").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message, { status = 0, code = "offline", fields } = {}) {
    super(message);
    Object.assign(this, { status, code, fields });
  }
}

/** The free API server sleeps when unused. Asking early means it is awake by the time someone signs in. */
export const wake = () => { fetch(`${API_URL}/health`).catch(() => {}); };

const request = async (method, path, { body, schema, token }) => {
  let response;
  try {
    response = await fetch(`${API_URL}/api/v1${path}`, {
      method,
      headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(body && { "Content-Type": "application/json" }) },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(90_000),
    });
  } catch {
    throw new ApiError(navigator.onLine ? "The server did not answer. Please try again." : "You are offline. Connect to the internet and try again.");
  }
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(data?.error?.message ?? "Something went wrong. Please try again.", { status: response.status, code: data?.error?.code ?? "server", fields: data?.error?.fields });
  if (!schema) return data;
  const result = schema.safeParse(data);
  if (!result.success) throw new ApiError("The app is out of date. Reload the page and try again.", { status: 500, code: "mismatch" });
  return result.data;
};

export const previewInvite = (code) => request("GET", `/invites/${code}`, { schema: r.invitePreview });

/** Every call the app makes. The demo in lib/demo.js offers the same functions without a server. */
export const createApi = (getToken) => {
  const call = async (method, path, schema, body) => request(method, path, { body, schema, token: await getToken() });
  return {
    me: () => call("GET", "/me", r.me),
    createProfile: (body) => call("POST", "/me", r.onlyUser, body),
    updateProfile: (body) => call("PATCH", "/me", r.onlyUser, body),
    deleteAccount: () => call("DELETE", "/me"),
    exportAll: () => call("GET", "/me/export", r.anything),
    weights: () => call("GET", "/me/weights", r.weights),
    saveWeight: ({ date, ...body }) => call("PUT", `/me/weights/${date}`, r.saved, body),
    deleteWeight: (date) => call("DELETE", `/me/weights/${date}`, r.onlyUser),
    importWeights: (entries) => call("POST", "/me/weights/import", r.imported, { entries }),
    acceptInvite: ({ id, share }) => call("POST", `/me/invites/${id}/accept`, r.group, { share }),
    declineInvite: (id) => call("DELETE", `/me/invites/${id}`),
    joinByCode: ({ code, share }) => call("POST", `/invites/${code}/join`, r.group, { share }),
    groups: () => call("GET", "/groups", r.groups),
    group: (id) => call("GET", `/groups/${id}`, r.group),
    createGroup: (body) => call("POST", "/groups", r.group, body),
    updateGroup: ({ id, ...body }) => call("PATCH", `/groups/${id}`, r.group, body),
    deleteGroup: (id) => call("DELETE", `/groups/${id}`),
    setGoal: ({ id, goal }) => (goal ? call("PUT", `/groups/${id}/goal`, r.group, goal) : call("DELETE", `/groups/${id}/goal`, r.group)),
    setShare: ({ id, share }) => call("PUT", `/groups/${id}/share`, r.group, { share }),
    transfer: ({ id, ownerUid }) => call("PUT", `/groups/${id}/owner`, r.group, { ownerUid }),
    removeMember: ({ id, uid }) => call("DELETE", `/groups/${id}/members/${uid}`),
    invites: (id) => call("GET", `/groups/${id}/invites`, r.invites),
    createInvite: ({ id, ...body }) => call("POST", `/groups/${id}/invites`, r.invite, body),
    revokeInvite: ({ id, inviteId }) => call("DELETE", `/groups/${id}/invites/${inviteId}`),
    cheer: ({ id, eventId, cheer }) => call("PUT", `/groups/${id}/events/${eventId}/cheer`, null, { cheer }),
  };
};
