/** An error whose code and message are safe to show to the person using the app. */
export class ApiError extends Error {
    constructor(status, code, message, fields) {
        super(message);
        Object.assign(this, { status, code, fields });
    }
}

export const notFound = (what) => new ApiError(404, 'not_found', `${what} was not found`);
export const forbidden = (message) => new ApiError(403, 'forbidden', message);
export const conflict = (code, message) => new ApiError(409, code, message);
export const invalid = (message, fields) => new ApiError(400, 'invalid', message, fields);
