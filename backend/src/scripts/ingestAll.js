console.log('Starting ingestAll.js');
console.log('Running ingestAll.js, looking in:', dataDir);
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import 'dotenv/config';
import { loadPDF, loadExcel, loadText } from '../utils/documentLoader.js';
import { processDocumentText } from '../services/ragService.js';

// __dirname equivalent in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ✅ Set dataDir to backend/files
const dataDir = path.resolve(__dirname, '../../files');
console.log('📂 Looking in:', dataDir);

const indexName = 'callcenteraiagent';

async function ingestAll() {
  try {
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
        console.log(`\uD83D\uDCC4 Ingesting: ${file}`);
        console.log(`\uD83D\uDCC2 Full file path: ${filePath}`); // Debug log
        let text = '';

        if (file.endsWith('.pdf')) {
          console.log(`📂 Full file path: ${filePath}`);

          text = await loadPDF(filePath);
        } else if (file.endsWith('.xlsx') || file.endsWith('.xls')) {
          text = loadExcel(filePath);
        } else if (file.endsWith('.txt')) {
          text = loadText(filePath);
        } else {
          console.warn(`  ⚠️ Skipping unsupported file type: ${file}`);
          continue;
        }

        const numChunks = await processDocumentText(indexName, text);
        console.log(`✅ Ingested ${numChunks} chunks from ${file}`);
      } catch (err) {
        console.error(`❌ Error ingesting ${file}:`, err);
      }
    }

    console.log('✅ All documents processed.');
  } catch (err) {
    console.error('❌ Failed to read data directory:', err);
  }
}

ingestAll();
