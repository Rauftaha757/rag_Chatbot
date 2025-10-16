import { Pinecone } from '@pinecone-database/pinecone';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// ✅ ESM equivalent of __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ✅ Load environment variables from ../../.env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// ✅ Initialize Pinecone client
const pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });

async function test() {
  try {
    const indexes = await pinecone.listIndexes();
    console.log('✅ Pinecone indexes:', indexes);
  } catch (err) {
    console.error('❌ Pinecone connection error:', err.message);
  }
}

test();
