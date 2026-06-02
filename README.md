# MeetMind-AI

MeetMind-AI is a production-grade AI-powered **Meeting Intelligence and Action Tracking System**. It ingests meeting transcripts, executes structured and strictly-grounded summaries, decision audits, and action-item extractions using the Google Gemini API (incorporating citation-validation checks to eliminate hallucinations), schedules cron-based reminder tasks, and posts alerts directly to users using the Telegram Bot API.

🌐 **Live Deployment URL**: [https://meetmindai.onrender.com](https://meetmindai.onrender.com)  
📖 **Interactive API Documentation (Swagger)**: [https://meetmindai.onrender.com/docs](https://meetmindai.onrender.com/docs)

---

## 🛠️ Tech Stack & Features

* **Runtime & Framework**: Node.js + Express.js + TypeScript
* **Database**: MongoDB with Mongoose (with indexes optimized for meeting and task queries)
* **AI Processing**: Google Gemini API (`gemini-1.5-flash`) via the official `@google/generative-ai` SDK
* **Notifications**: Telegram Bot API integration (dependency-free direct HTTP client)
* **Scheduling**: `node-cron` scheduled overdue checker
* **Validation**: Centralized Zod request schema validation
* **Logging**: Structured JSON Logging via Winston
* **Traceability**: Unified request-bound tracing with `AsyncLocalStorage` and custom header propagation
* **API Documentation**: Interactive Swagger/OpenAPI interactive dashboard hosted at `/docs`
* **Bonus - Containerization**: Docker and Docker Compose configured

---

## 📂 Folder Architecture

```
src/
├── config/           # App settings, DB connections, Winston logs configuration
├── auth/             # Authentication & user profile endpoints
├── meetings/         # Meeting storage, listing, and AI analysis pipelines
├── action-items/     # Task registration, status patches, and overdue queries
├── ai/               # Gemini client integration and citation verification filters
├── reminders/        # node-cron scheduled tasks detecting past-due actions
├── integrations/     # Telegram Bot API message dispatch client
├── middleware/       # Express route protection, request trace generation, validation & error handler
├── routes/           # Central Express router assembly
├── docs/             # Swagger UI OpenAPI mapping specifications
├── utils/            # AsyncLocalStorage trace contexts, standard responders, error classes
├── models/           # Mongoose schemas (User, Meeting, ActionItem, ReminderHistory)
└── tests/            # Test suites (Unit & Integration tests)
```

---

## 🚀 Quick Start

### Prerequisites
* Node.js (v18+)
* MongoDB running locally or on MongoDB Atlas

### 1. Installation
Clone the repository and run:
```bash
npm install
```

### 2. Configure Environment
Create a `.env` file from the example template:
```bash
cp .env.example .env
```
Fill out the variables:
* `MONGO_URI`: E.g. `mongodb://localhost:27017/meetmind-ai`
* `JWT_SECRET`: Secret key to secure user JWT tokens
* `GEMINI_API_KEY`: API key for Gemini models
* `TELEGRAM_BOT_TOKEN`: Token obtained from BotFather

*Note: The app contains a **local mock fallback** for both Gemini and Telegram. If keys are missing or set to `mock_gemini_key_for_testing`, the app runs successfully using heuristic analyzers and logging messages to the terminal.*

### 3. Run Development Server
```bash
npm run dev
```
The server will bind to `http://localhost:3000`. You can visit the API documentation dashboard at:
👉 **[http://localhost:3000/docs](http://localhost:3000/docs)**

### 4. Run Tests
```bash
npm run test
```

---

## 🐳 Docker Deployment

To spin up the entire application stack including MongoDB inside containers:
```bash
docker-compose up --build
```
The app will be available on `http://localhost:3000`.

---

## 📝 API Endpoints Quick Reference

### Public System Routes
* `GET /health` - Health status indicator
* `GET /api/evaluation` - Candidate and features report

### Authentication & Profile
* `POST /api/auth/register` - Create user account
* `POST /api/auth/login` - Obtain JWT token
* `PATCH /api/users/telegram` - Save user Telegram Chat ID for alerts (Bearer Token required)

### Meetings (Bearer Token required)
* `POST /api/meetings` - Store a new meeting and transcript
* `GET /api/meetings` - List paginated meetings (supports `participantEmail` and `titleSearch` filters)
* `GET /api/meetings/:id` - Fetch meeting transcript and AI analysis payload
* `POST /api/meetings/:id/analyze` - Trigger Gemini transcription analysis (returns grounded summary, action items, decisions, suggestions, and auto-populates the action items database)

### Action Items (Bearer Token required)
* `POST /api/action-items` - Register an action item manually
* `PATCH /api/action-items/:id/status` - Update status (`PENDING`, `IN_PROGRESS`, `COMPLETED`)
* `GET /api/action-items` - Query items (filters: `status`, `assignee` email, `meetingId`)
* `GET /api/action-items/overdue` - Find all items with `status != COMPLETED` and due date in the past
* `POST /api/reminders/trigger` - Force check scheduler to run immediately and alert overdue users on Telegram
