import { Hono } from 'hono';
import type { App } from './env';
import { admin } from './routes/admin';

const app = new Hono<App>();

app.route('/api/admin', admin);
app.notFound((c) => c.json({ error: 'Not found' }, 404));

export default app;
