import { loadEnv } from './config/env.js';
import { createApp } from './ui/http/server.js';

const env = loadEnv();
const app = createApp(env);

app.listen(env.PORT, () => {
  console.log(`Backend listening on port ${env.PORT}`);
});
