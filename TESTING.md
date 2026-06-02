# Testing Guide

This document describes how to execute, configure, and expand the test suite for MeetMind-AI.

---

## Testing Stack

We use:
* **Jest**: Test runner and assertions.
* **ts-jest**: TypeScript compiler preset for Jest.
* **Supertest**: Library to make HTTP requests against the Express app without binding ports, allowing fast, isolated testing of controller routes.
* **Mongodb-Memory-Server** (Optional) or standard test database: For simplicity and portability in this workspace, we run tests against a dedicated test database (e.g. `meetmind-ai-test`) or mock the database queries. In our test suite, we configure connection hooks that connect to MongoDB with a separate suffix `_test` to keep development and testing isolated.

---

## Scripts

### Run all tests
```bash
npm run test
```

This runs:
* Unit tests (testing grounding checks and text validation).
* Integration tests (testing endpoints with mock tokens and database transactions).

---

## Test Directory Structure

```
src/
└── tests/
    ├── unit/
    │   └── ai-grounding.test.ts   # Tests the citation validation logic
    └── integration/
        ├── auth.test.ts          # Tests register, login, and telegram update
        ├── meetings.test.ts      # Tests meeting creation, listing, and analysis
        └── action-items.test.ts  # Tests manual creation, status patches, and overdue checks
```

---

## Grounding & Mock Strategy

To make tests fast, deterministic, and runnable offline:
1. **Gemini API is Mocked**: The test environment configures `GEMINI_API_KEY=mock_gemini_key_for_testing` which diverts requests to the local mock heuristic analysis in `AIService`. This tests the entire application stack (routers, controllers, database models, and validation logic) without hitting actual Google endpoints or incurring costs.
2. **Telegram API is Mocked**: The test suite uses the built-in console logging fallback of `TelegramService` when no token is defined, allowing alerts validation to pass seamlessly.
