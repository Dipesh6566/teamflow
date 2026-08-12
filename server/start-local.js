import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { exec } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startLocalEnv() {
  console.log('Starting MongoDB Memory Server...');
  const mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  
  console.log(`MongoDB running in memory at: ${mongoUri}`);
  
  // Set the URI for the backend
  process.env.MONGO_URI = mongoUri;
  process.env.NODE_ENV = 'development';
  
  console.log('Starting Backend Server...');
  // Import the server entry point directly so it uses the memory server
  import('./server.js');
}

startLocalEnv().catch(console.error);
