# Architectural Decisions Log

This document records the key architectural choices, design patterns, and tech stack trade-offs made during the development of MeetMind-AI.

---

## 1. Request Traceability via AsyncLocalStorage

### Context
We needed to trace incoming HTTP requests across database operations, scheduler events, and services. Manually passing a `traceId` argument down through every service function creates API bloat and is highly error-prone.

### Decision
We implemented request-bound trace propagation using Node's native `AsyncLocalStorage` (`src/utils/trace-context.ts`).
* A custom trace middleware extracts or generates a unique UUID on request entry.
* The request is run inside the `AsyncLocalStorage` context.
* A custom Winston formatter retrieves the active request context dynamically and appends the `traceId` to logs.

### Consequences
* **Clean APIs**: Services and database queries do not need to accept a `traceId` parameter.
* **Unified logs**: Every log statement generated during a request automatically has the correct `traceId`.

---

## 2. Dependency-Free Telegram Bot Integration

### Context
Standard Telegram bot frameworks (like Telegraf) add substantial dependency bloat, require webhooks or polling configurations, and are prone to breaking changes.

### Decision
We implemented a lightweight, dependency-free Telegram client in `src/integrations/telegram.service.ts` using Node's built-in `fetch` API.
* Communicates directly via HTTPS POST requests to `https://api.telegram.org/bot<token>/sendMessage`.
* Encapsulates markdown parsing and logging.

### Consequences
* **Zero Overhead**: No extra dependencies to maintain or update.
* **Resiliency**: Simplifies error tracing because there are no abstraction layers hiding HTTP failures.

---

## 3. Dynamic Local Mock AI Fallback

### Context
During integration testing or developer boarding, API keys for external services (like Google Gemini) are often unavailable. Crashing the backend when API keys are absent prevents local runs and demo testing.

### Decision
We implemented a local mock heuristic parser inside `AIService` (`src/ai/ai.service.ts`).
* If `GEMINI_API_KEY` is not present, or is set to `mock_gemini_key_for_testing`, the service falls back to scanning the transcript using keyphrase extraction.
* It constructs a fully compliant `IMeetingAnalysis` object with real, grounded citations mapped directly to the transcript's timestamps.

### Consequences
* **Self-Contained Dev Setup**: Developers can clone the repository, run `npm run dev`, and run analyses immediately without configuration dependencies.
* **Consistent Testing**: Integration test suites run offline, running quickly and deterministically.

---

## 4. User-Level Telegram Chat ID Association

### Context
In real-world settings, reminders must route to the user assigned to the action item. Broadcasting all notifications to a single chat ID is not a viable production-grade pattern.

### Decision
We chose to store `telegramChatId` directly on the User model.
* We added a PATCH endpoint `/api/users/telegram` allowing authenticated users to register or update their Telegram Chat ID.
* The scheduler queries the assignee's email, retrieves the matching user document, and sends the notification to their personal `telegramChatId`.
* We kept a fallback warning log if no chat ID is found, ensuring clear visibility.

### Consequences
* **Personalized Alerts**: Reminders are delivered directly to the correct individual.
* **Improved Security**: Users only receive alerts for tasks they own.
