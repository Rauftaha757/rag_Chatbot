import { Pinecone } from '@pinecone-database/pinecone';
import 'dotenv/config';

const pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
const index = pinecone.index('callcenteraiagent'); // Use your index name

async function clearIndex() {
  await index._delete({
    deleteAll: true,
    namespace: process.env.PINECONE_NAMESPACE || '',
  });
  console.log('✅ All vectors deleted from namespace:', process.env.PINECONE_NAMESPACE || '[default]');
}

clearIndex(); 