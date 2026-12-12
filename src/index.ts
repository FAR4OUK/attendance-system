import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { App } from './env';
import { admin, staff } from './routes/admin';
import { auth } from './routes/auth';
import { scan } from './routes/scan';
import { screens, sessions } from './routes/sessions';
import { students, table } from './routes/table';

const app = new Hono<App>();

// Cookies sign people in, so changes must come from this website itself.
app.use('/api/*', async (c, next) => {
  if (c.req.method !== 'GET' && c.req.header('origin') !== c.env.ORIGIN) {
    return c.json({ error: 'This request came from the wrong address' }, 403);
  }
  await next();
  c.header('Cache-Control', 'no-store');
});

app.route('/api/auth', auth);
app.route('/api/admin', admin);
app.route('/api/sessions', sessions);
app.route('/api/screens', screens);
app.route('/api/scan', scan);
app.route('/api/table', table);
app.route('/api', students);
app.route('/api', staff);
app.notFound((c) => c.json({ error: 'Not found' }, 404));
app.onError((error, c) => {
  if (error instanceof HTTPException) return c.json({ error: error.message }, error.status);
  if (error instanceof SyntaxError) return c.json({ error: 'The request was not understood' }, 400);
  console.error(error);
  return c.json({ error: 'Something went wrong. Please try again.' }, 500);
});

export default app;
