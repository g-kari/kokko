import { Hono } from 'hono';
import type { Env } from './types';
import { requestLogger } from './middleware/logger';
import receiptsRoute from './routes/receipts';
import uploadRoute from './routes/upload';

const app = new Hono<{ Bindings: Env }>();

app.use('*', requestLogger);

app.route('/api/receipts', uploadRoute);
app.route('/api/receipts', receiptsRoute);

app.get('/api/health', (c) => c.json({ status: 'ok' }));

export default app;
