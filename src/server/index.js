import path from 'node:path';
import { openDatabase } from '../db/database.js';
import { createAppServer } from './app.js';

const PORT = Number(process.env.PORT || 3456);
const DB_PATH = process.env.DATABASE_PATH || path.resolve('data/profpulse.sqlite');

const db = openDatabase(DB_PATH);
const server = createAppServer(db);

server.listen(PORT, '127.0.0.1', () => {
  console.log(`ProfPulse server berjalan di http://127.0.0.1:${PORT} (db: ${DB_PATH})`);
});
