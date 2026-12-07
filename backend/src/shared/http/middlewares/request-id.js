import { randomUUID } from 'node:crypto';
import { REQUEST_ID_HEADER } from '../../../config/constants.js';

const SAFE_REQUEST_ID_PATTERN = /^[a-zA-Z0-9._-]{8,64}$/;

/**
 * Attaches a unique requestId (`req.id`) and mirrors it in the `x-request-id` response header.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export function requestIdMiddleware(req, res, next) {
  const incoming = req.get(REQUEST_ID_HEADER);
  const requestId =
    typeof incoming === 'string' && SAFE_REQUEST_ID_PATTERN.test(incoming)
      ? incoming
      : randomUUID();

  req.id = requestId;
  res.setHeader(REQUEST_ID_HEADER, requestId);
  next();
}
