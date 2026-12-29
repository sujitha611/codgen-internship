import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import { getJwtSecret } from './config/env.js';
import { createApp } from './app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    getJwtSecret();
    await connectDB();
    console.log('Connected to MongoDB');

    const app = createApp();
    app.listen(PORT, () => {
      console.log(`SplitEasy Week 3 API listening on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start SplitEasy Week 3 server:', error.message);
    process.exit(1);
  }
}

startServer();
