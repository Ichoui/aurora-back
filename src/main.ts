import express from 'express';
import { HttpsFunction, onRequest } from 'firebase-functions/v2/https';
import { error, info } from 'firebase-functions/logger';
import { createNestServer } from './bootstrap';
import type { ApiErrorResponse } from './common/api-exception.filter';

type AuroraServer = ReturnType<typeof express>;
let initialization: Promise<AuroraServer> | undefined;

function initializeServer(): Promise<AuroraServer> {
  const server = express();
  return createNestServer(server)
    .then(() => {
      info('Les Aurores sont prêtes 🚀');
      return server;
    })
    .catch((error: unknown) => {
      initialization = undefined;
      throw error;
    });
}

export const aurora: HttpsFunction = onRequest(async (request, response) => {
  // Une seule initialisation partagée entre les requêtes concurrentes à froid.
  let server: AuroraServer;
  try {
    server = await (initialization ??= initializeServer());
  } catch (err) {
    error('Firebase initialization failed', { errorType: err instanceof Error ? err.name : typeof err });
    response.status(503).json({
      statusCode: 503,
      message: 'Service temporarily unavailable',
      error: 'Service Unavailable',
    } satisfies ApiErrorResponse);
    return;
  }

  server(request, response);
});
