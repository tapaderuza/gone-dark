import express from 'express';
import { Hono } from 'hono';
import { getRequestListener } from '@hono/node-server';
import { createServer, getServerPort } from '@devvit/web/server';
import { createTelemetryRouter } from '@devvit/analytics/server/reddit';
import { api } from './routes/api';
import { menu } from './routes/menu';
import { scheduler, triggers } from './routes/triggers';

const app = new Hono();
const internal = new Hono();

internal.route('/menu', menu);
internal.route('/triggers', triggers);
internal.route('/scheduler', scheduler);

app.route('/api', api);
app.route('/internal', internal);

// Devvit Journeys ships its router for Express only. Express serves
// /api/telemetry/* (and parses those bodies only); everything else goes to Hono.
const hono = getRequestListener(app.fetch);
const server = express();
server.use('/api/telemetry', createTelemetryRouter({ basePath: '' }));
server.use((req, res) => hono(req, res));

createServer(server).listen(getServerPort());
