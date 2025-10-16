# InsuranceBot Backend

A Retrieval-Augmented Generation (RAG) backend for insurance Q&A, using Node.js, Express, OpenAI, and Qdrant for fast local vector search.

---

## Table of Contents
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Environment Setup](#environment-setup)
- [Running Qdrant (Vector Database)](#running-qdrant-vector-database)
- [Ingesting Documents](#ingesting-documents)
- [Running the Backend Server](#running-the-backend-server)
- [Project Structure](#project-structure)
- [Troubleshooting](#troubleshooting)

---

## Prerequisites

- **Node.js** (v18 or newer recommended)
- **npm** (comes with Node.js)
- **Docker** (for running Qdrant locally)
- **OpenAI API Key** (for embeddings and LLM)

---

## Installation

1. **Clone the repository:**
   ```sh
   git clone <your-repo-url>
   cd InsuranceBot/backend
   ```

2. **Install backend dependencies:**
   ```sh
   npm install
   ```

---

## Environment Setup

1. **Copy the example environment file and fill in your keys:**
   ```sh
   cp .env.example .env
   # Then edit .env and add your OpenAI API key
   ```
   Example `.env` variables:
   ```env
   OPENAI_API_KEY=sk-...
   # (Other config as needed)
   ```

---

## Running Qdrant (Vector Database)

Qdrant is used for fast local vector search. Run it via Docker:

```sh
# In a terminal (Docker must be installed and running)
docker run -d --name qdrant -p 6333:6333 qdrant/qdrant
```
- Qdrant will be available at http://localhost:6333

---

## Ingesting Documents

1. **Place your PDF, Excel, or text files in:**
   ```
   backend/files/
   ```
2. **Run the ingestion script to process and store document chunks in Qdrant:**
   ```sh
   node src/scripts/ingestFiles.js
   ```
   - You should see logs indicating successful ingestion.

---

## Running the Backend Server

Start the Express server:
```sh
npm run dev
# or
node src/index.js
```
- The server will run on `http://localhost:3001` by default.
- Health check: `GET http://localhost:3001/health`

---

## Project Structure

- `src/index.js` — Express server entry point
- `src/routes/` — API route handlers
- `src/services/` — Business logic (RAG, OpenAI, Qdrant, etc.)
- `src/utils/` — Utility functions (document loaders, etc.)
- `files/` — Directory for source documents to ingest
- `scripts/` — Ingestion and utility scripts

---

## Troubleshooting

- **Qdrant not running?**
  - Make sure Docker is running and the Qdrant container is up: `docker ps`
- **OpenAI errors?**
  - Check your API key and network connection.
- **Slow responses?**
  - Most latency comes from OpenAI API calls. Try using `gpt-3.5-turbo` for faster answers.
- **Need to reset vector DB?**
  - Stop and remove the Qdrant container: `docker stop qdrant && docker rm qdrant`

---

For frontend setup, see the `../frontend/README.md`. 