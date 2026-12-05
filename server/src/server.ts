import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createApp } from './app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const port = Number(process.env.PORT) || 3010;
const app = createApp();

app.listen(port, () => {
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-flash-latest';
  console.log(`MindMate AI server listening on http://localhost:${port}`);
  console.log(`AI configured: ${Boolean(process.env.GEMINI_API_KEY?.trim())} · model: ${model}`);
});
