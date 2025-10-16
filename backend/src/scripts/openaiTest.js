import { OpenAI } from 'openai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Equivalent of __dirname in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ✅ Load environment variables from ../../.env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// ✅ Initialize OpenAI
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function test() {
  try {
    const response = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: 'Hello, world!',
    });
    console.log('OpenAI embedding response:', response.data[0].embedding.slice(0, 5), '...');
  } catch (err) {
    console.error('OpenAI connection error:', err.message);
  }
}

test();
