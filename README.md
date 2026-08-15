# AI Resume Analyzer

An AI-powered resume analysis and ATS (Applicant Tracking System) simulation tool with Retrieval-Augmented Generation (RAG) capabilities.

## Architecture & Technology Stack
- **Frontend:** Vanilla HTML/CSS/JS (Glassmorphism design)
- **Backend:** Node.js, Express.js
- **Database:** PostgreSQL (with Neon/pgvector)
- **AI Models:** Google Gemini (`gemini-2.0-flash` for generation, `text-embedding-004` for embeddings)

## Features
1. **ATS Resume Analysis**: Upload a PDF, Word, or image resume to get an ATS score, missing skills, and improvement suggestions.
2. **RAG Resume Chat**: Chat with your uploaded resumes. The system chunks and embeds your resume, storing it in PostgreSQL using `pgvector`. When you ask a question, it retrieves the most relevant chunks using Cosine Similarity Search and feeds them as context to Gemini to ground the answers.

## RAG Pipeline Architecture

```text
Document
 ↓
Extraction (pdf-parse, mammoth, tesseract)
 ↓
Chunking (chunkingService.js)
 ↓
Embedding (embeddingService.js via Gemini API)
 ↓
Storage (PostgreSQL pgvector)
 ↓
Similarity Search (Cosine Distance)
 ↓
Top-K Retrieval
 ↓
Context Construction
 ↓
Gemini Generation (ragService.js)
 ↓
Answer
```

## Setup & Local Development

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Environment Variables:**
   Create a `.env` file in the root directory:
   ```env
   PORT=5000
   SESSION_SECRET=your_secret
   GOOGLE_CLIENT_ID=your_google_id
   GOOGLE_CLIENT_SECRET=your_google_secret
   GEMINI_API_KEY=your_gemini_api_key
   
   # PostgreSQL Connection string (e.g. from Neon)
   DATABASE_URL=postgres://user:password@host/dbname?sslmode=require
   ```

3. **Initialize Database:**
   Run the database initialization script to create the tables and enable the `vector` extension:
   ```bash
   node initDb.js
   ```

4. **Start the server:**
   ```bash
   npm start
   ```

## Security
- Chunks and embeddings are stored with the `user_id`.
- Vector similarity searches strictly filter by `user_id`, ensuring users can never query or retrieve context from another user's documents.
- API keys and database credentials remain securely server-side.
