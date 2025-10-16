import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import 'dotenv/config';
import { loadPDF, loadExcel, loadText } from '../utils/documentLoader.js';
import { processDocumentTextQdrant, ensureQdrantCollection } from '../services/ragService.js';

// __dirname equivalent in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Set dataDir to backend/files
const dataDir = path.resolve(__dirname, '../../files');

const collectionName = 'callcenteraiagent';

async function ingestFiles() {
  try {
    await ensureQdrantCollection(); // Ensure Qdrant collection exists
    const files = fs.readdirSync(dataDir).filter(f =>
      f.endsWith('.pdf') || f.endsWith('.xlsx') || f.endsWith('.xls') || f.endsWith('.txt')
    );

    if (files.length === 0) {
      console.warn('⚠️ No supported files found in', dataDir);
      return;
    }

    for (const file of files) {
      const filePath = path.join(dataDir, file);
      try {
        let text = '';

        if (file.endsWith('.pdf')) {
          text = await loadPDF(filePath);
        } else if (file.endsWith('.xlsx') || file.endsWith('.xls')) {
          text = loadExcel(filePath);
        } else if (file.endsWith('.txt')) {
          text = loadText(filePath);
        } else {
          continue;
        }

        const numChunks = await processDocumentTextQdrant(collectionName, text);
        console.log(`✅ Ingested ${numChunks} chunks from ${file}`);
      } catch (err) {
        console.error(`❌ Error ingesting ${file}:`, err.message || err);
      }
    }

    console.log('✅ All documents processed.');
  } catch (err) {
    console.error('❌ Failed to read data directory:', err.message || err);
  }
}

ingestFiles(); 