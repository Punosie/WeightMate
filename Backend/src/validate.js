import { invalid } from './errors.js';

const check = (schema, value, where) => {
    const result = schema.safeParse(value ?? {});
    if (result.success) return result.data;
    const fields = {};
    for (const issue of result.error.issues) fields[issue.path.join('.') || where] ??= issue.message;
    throw invalid('Please check the highlighted fields', fields);
};

/** Validates params and body, then hands the clean copy to the handler as `input`. The query string is unused, so it must be empty. */
export const route = ({ params, body }, handler, status = 200) => async (req, res) => {
    if (Object.keys(req.query).length) throw invalid('This address takes no query', { query: 'Not allowed' });
    const input = { ...(params && check(params, req.params, 'params')), ...(body && { body: check(body, req.body, 'body') }) };
    const result = await handler(input, req);
    if (result === undefined) res.status(204).end();
    else res.status(status).json(result);
};
