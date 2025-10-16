import { OpenAI } from 'openai';
import { QdrantClient } from '@qdrant/js-client-rest';
import { ChatOpenAI } from '@langchain/openai';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import 'dotenv/config';

// ✅ Initialize OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// ✅ Initialize Qdrant
const qdrant = new QdrantClient({ url: 'http://localhost:6333' });

const QDRANT_COLLECTION = 'callcenteraiagent';
const QDRANT_VECTOR_SIZE = 1536; // OpenAI embedding size (adjust if needed)

/**
 * Ensure the Qdrant collection exists (create if not).
 */
async function ensureQdrantCollection() {
  const collections = await qdrant.getCollections();
  if (!collections.collections.some(c => c.name === QDRANT_COLLECTION)) {
    await qdrant.createCollection(QDRANT_COLLECTION, {
      vectors: {
        size: QDRANT_VECTOR_SIZE,
        distance: 'Cosine',
      },
    });
    console.log(`✅ Created Qdrant collection: ${QDRANT_COLLECTION}`);
  } else {
    console.log(`Qdrant collection already exists: ${QDRANT_COLLECTION}`);
  }
}

// ✅ Helper: Chunk text into ~1000 character segments
function chunkText(text, chunkSize = 1000, overlap = 200) {
  const chunks = [];
  let i = 0;
  while (i < text.length) {
    const chunk = text.slice(i, i + chunkSize);
    chunks.push(chunk);
    i += chunkSize - overlap;
  }
  return chunks;
}

// ✅ Generate embeddings for an array of text chunks
async function embedChunks(chunks) {
  const embeddings = [];
  const model = process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small';

  for (const chunk of chunks) {
    const response = await openai.embeddings.create({
      model,
      input: chunk,
    });
    embeddings.push(response.data[0].embedding);
  }

  return embeddings;
}

/**
 * Upsert embeddings and chunks to Qdrant
 */
async function upsertToQdrant(collectionName, chunks, embeddings) {
  // Each chunk/embedding becomes a Qdrant point
  const points = chunks.map((chunk, i) => ({
    id: Date.now() + i, // unique ID (could use uuid for production)
    vector: embeddings[i],
    payload: { text: chunk },
  }));
  await qdrant.upsert(collectionName, { points });
  console.log(`✅ Upserted ${points.length} vectors to Qdrant collection: ${collectionName}`);
}

/**
 * Main pipeline: process document text and store in Qdrant
 */
async function processDocumentTextQdrant(collectionName, text) {
  const chunks = chunkText(text);
  const embeddings = await embedChunks(chunks);
  await upsertToQdrant(collectionName, chunks, embeddings);
  return chunks.length;
}

/**
 * Retrieve top-k relevant chunks from Qdrant
 */
async function retrieveRelevantChunksQdrant(collectionName, query, topK = 5) {
  console.info('[Retrieval] Starting embedding generation for query...');
  const embedStart = Date.now();
  const queryEmbeddingResponse = await openai.embeddings.create({
    model: 'text-embedding-3-small',
    input: query,
  });
  const embedDuration = Date.now() - embedStart;
  console.info(`[Retrieval] OpenAI embedding generated in ${embedDuration} ms.`);
  const queryEmbedding = queryEmbeddingResponse.data[0].embedding;

  console.info('[Retrieval] Starting Qdrant vector search...');
  const qdrantStart = Date.now();
  const results = await qdrant.search(collectionName, {
    vector: queryEmbedding,
    limit: topK,
    with_payload: true,
  });
  const qdrantDuration = Date.now() - qdrantStart;
  console.info(`[Retrieval] Qdrant search completed in ${qdrantDuration} ms.`);

  return results.map(match => match.payload?.text || '');
}

/**
 * Generate answer using LangChain's ChatOpenAI, with Qdrant context
 */
async function answerQueryQdrant(collectionName, query, topK = 5) {
  const contextChunks = await retrieveRelevantChunksQdrant(collectionName, query, topK);
  const context = contextChunks.join('\n---\n');

  const systemPrompt = `You are an insurance customer support assistant. Answer the user's question using ONLY the information in the provided context. If the answer is not in the context, say you don't know. Always format your response in Markdown.`;

  const chat = new ChatOpenAI({
    openAIApiKey: process.env.OPENAI_API_KEY,
    modelName: 'gpt-3.5-turbo', // switched from gpt-4o to gpt-3.5-turbo for speed
    temperature: 0,
  });

  console.info('[Retrieval] Starting OpenAI LLM answer generation...');
  const llmStart = Date.now();
  const messages = [
    new SystemMessage(`${systemPrompt}\n\nContext:\n${context}`),
    new HumanMessage(query),
  ];
  const response = await chat.invoke(messages);
  const llmDuration = Date.now() - llmStart;
  console.info(`[Retrieval] OpenAI LLM answer generated in ${llmDuration} ms.`);
  return response.content;
}

export {
  chunkText,
  embedChunks,
  upsertToQdrant,
  processDocumentTextQdrant,
  retrieveRelevantChunksQdrant,
  answerQueryQdrant,
  qdrant,
  ensureQdrantCollection,
};
