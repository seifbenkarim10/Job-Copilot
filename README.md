# 🤖 Job Copilot

A production-style AI microservice that sits on top of a job aggregation platform and answers natural language queries using **Retrieval Augmented Generation (RAG)**. Built to demonstrate how LLM capabilities can be layered onto existing backend infrastructure without replacing it.

> "I built the API. Then I added an AI layer on top of it."

---

## Why This Exists

Most AI demos use hardcoded data or toy datasets. This service uses **real job listings** — pulled directly from a live MongoDB database populated by a multi-source ingestion pipeline running on a queue-based scheduler.

The goal was to answer a specific engineering question: *how do you make an LLM useful when it has no knowledge of your domain data?*

The answer is RAG. This project is a clean, opinionated implementation of that pattern — built as a standalone microservice that works independently of the other services in the system.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Job Copilot API                          │
│                        Port 3002                                │
│                                                                 │
│   POST /chat          → Direct LLM (no retrieval)              │
│   POST /rag/index     → Embed jobs into Qdrant                  │
│   POST /rag/query     → RAG pipeline (retrieve + generate)      │
│   GET  /rag/status    → Index health check                      │
└──────────────┬──────────────────────────┬───────────────────────┘
               │                          │
               ▼                          ▼
   ┌───────────────────┐      ┌───────────────────────┐
   │   Ollama (local)  │      │   Qdrant Vector DB    │
   │   llama3.2        │      │   Port 6333           │
   │   nomic-embed-text│      │   jobs collection     │
   └───────────────────┘      └───────────────────────┘
                                          ▲
                                          │ embeddings
               ┌──────────────────────────┘
               │
   ┌───────────────────────┐
   │   MongoDB             │
   │   Port 27018          │
   │   job-platform DB     │
   │   (read-only access)  │
   └───────────────────────┘
```

### RAG Pipeline

```
INDEXING (POST /rag/index):
MongoDB jobs → jobToText() → nomic-embed-text → vectors → Qdrant

QUERYING (POST /rag/query):
User question → embed → Qdrant similarity search (top-k)
             → retrieved job docs → LLM context window
             → llama3.2 generates answer → return with sources
```

---

## Design Decisions

### Direct DB access over HTTP API calls
The copilot reads directly from the job-platform MongoDB rather than calling the REST API. This makes the service **fully independent** — it runs even when job-platform is offline. The tradeoff is a read-only coupling to the database schema, which is acceptable given both services are maintained together.

### Local LLM over cloud API
Using Ollama with llama3.2 and nomic-embed-text keeps the entire stack offline-capable, cost-free for development, and avoids sending proprietary data to third-party APIs. The architecture is provider-agnostic — swapping to OpenAI or Anthropic requires changing one import and one config value.

### Qdrant over Chroma
Qdrant offers a production-ready REST API, persistent storage via Docker volumes, and better performance at scale. Chroma is simpler to start with but has less operational maturity. For a portfolio project that should reflect production thinking, Qdrant is the right choice.

### k=5 retrieval default
Retrieving 5 documents balances context quality against context window limits. Too few → the LLM misses relevant jobs. Too many → the prompt exceeds the model's effective context and answer quality degrades. This is exposed as a configurable parameter in the query DTO.

### Batched indexing (20 jobs per batch)
Embedding 200+ documents in a single call overwhelms the local Ollama instance. Batching at 20 keeps memory pressure manageable and allows progress logging — important for observability during a long indexing operation.

---

## Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| Framework | NestJS | Modular service structure, DI |
| LLM | Ollama + llama3.2 | Local language model, no API cost |
| Embeddings | nomic-embed-text | Text → vector conversion |
| Vector DB | Qdrant | Similarity search, persistent storage |
| Database | MongoDB + Mongoose | Read job data from job-platform DB |
| AI Framework | LangChain.js | LLM/embedding/vectorstore abstractions |
| Config | @nestjs/config | Environment-based configuration |
| Validation | class-validator | DTO input validation |

---

## API Reference

### Chat (direct LLM — no retrieval)

```http
POST /api/v1/chat
Content-Type: application/json

{
  "message": "What skills do I need to become a senior backend engineer?"
}
```

```json
{
  "reply": "...",
  "model": "llama3.2"
}
```

### RAG — Index jobs

```http
POST /api/v1/rag/index
```

```json
{
  "indexed": 200
}
```

### RAG — Query with retrieval

```http
POST /api/v1/rag/query
Content-Type: application/json

{
  "question": "What remote senior backend jobs are available?",
  "k": 5
}
```

```json
{
  "answer": "Based on current listings, there are several remote senior backend positions...",
  "sources": [
    {
      "title": "Senior Backend Engineer",
      "company": "Stripe",
      "applyUrl": "https://..."
    }
  ]
}
```

### RAG — Index status

```http
GET /api/v1/rag/status
```

```json
{
  "isIndexed": true
}
```

---

## RAG Limitations (the honest part)

This project was built to understand RAG — including where it breaks down:

**Retrieval misses** — if the user's question doesn't semantically match the job descriptions in the vector store, relevant jobs won't be retrieved. A question about "distributed systems" might miss a job titled "backend infrastructure engineer" even if the description is relevant.

**Stale embeddings** — the vector index is a snapshot. New jobs added after indexing won't appear in results until `POST /rag/index` is called again. A production system would trigger re-indexing automatically after ingestion runs.

**Context window limits** — increasing k retrieves more jobs but eventually exceeds the model's effective context window. Answer quality peaks around k=5–8 for llama3.2 and degrades beyond that.

**Hallucination on thin context** — when retrieved jobs are only marginally relevant, the LLM may fill gaps with plausible-sounding but fabricated details. The system prompt instructs the model to acknowledge when data is insufficient, but this isn't foolproof.

**These aren't bugs — they're the known trade-offs of the RAG pattern.** Understanding them is the point.

---

## Getting Started

### Prerequisites
- Node.js 18+
- Docker + Docker Compose
- Ollama installed

### 1. Clone

```bash
git clone https://github.com/your-username/job-copilot.git
cd job-copilot
```

### 2. Install

```bash
npm install
```

### 3. Pull models

```bash
ollama pull llama3.2
ollama pull nomic-embed-text
```

### 4. Configure

```bash
cp .env.example .env
```

```env
PORT=3002
MONGODB_URI=mongodb://localhost:27018/job-platform
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2
```

### 5. Start infrastructure

```bash
# start Qdrant
docker compose up -d

# start Ollama
ollama serve
```

### 6. Run

```bash
npm run start:dev
```

### 7. Index and query

```bash
# build the vector index (2-5 minutes)
curl -X POST http://localhost:3002/api/v1/rag/index

# query with real data
curl -X POST http://localhost:3002/api/v1/rag/query \
  -H "Content-Type: application/json" \
  -d '{"question": "What remote NestJS jobs are available above 100k?"}'
```

---

## Project Structure

```
src/
├── app.module.ts
├── main.ts
├── config/
│   └── configuration.ts
└── modules/
    ├── chat/
    │   ├── dto/
    │   │   └── chat.dto.ts
    │   ├── chat.service.ts        ← direct LLM calls
    │   ├── chat.controller.ts
    │   └── chat.module.ts
    └── rag/
        ├── dto/
        │   └── query.dto.ts
        ├── schemas/
        │   ├── job.schema.ts      ← read-only, mirrors job-platform
        │   ├── company.schema.ts
        │   └── skill.schema.ts
        ├── jobs.fetcher.ts        ← fetches + formats jobs from MongoDB
        ├── rag.service.ts         ← indexing + retrieval + generation
        ├── rag.controller.ts
        └── rag.module.ts
```

---

## Part of a Larger System

This service is the third microservice in a distributed job platform:

| Service | Port | Purpose |
|---|---|---|
| [job-platform](https://github.com/your-username/job-platform) | 3000 | Job aggregation API, search, ingestion pipeline |
| [auth-service](https://github.com/your-username/auth-service) | 3001 | Standalone JWT authentication |
| **job-copilot** (this) | 3002 | AI-powered job search via RAG |

Each service is independently deployable, owns its own data layer, and communicates over HTTP.

---

## Roadmap

- [ ] Conversation memory — multi-turn chat with context retention
- [ ] LangChain chains — resume analysis against job descriptions
- [ ] LangGraph agents — LLM decides which tool to call (search, filter, compare)
- [ ] Auto re-indexing — trigger after job-platform ingestion completes
- [ ] Resume upload — embed and store user resumes for matching
- [ ] Streaming responses — stream LLM output token by token

---

## Scripts

```bash
npm run start:dev     # development with hot reload
npm run build         # compile TypeScript
npm run start:prod    # run compiled build
npm run lint          # ESLint
```

---

## License

MIT
EOF