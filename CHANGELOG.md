# Changelog

All notable changes to the MeetMind-AI project will be documented in this file.

## [1.0.0] - 2026-06-02

### Added
- **Project Scaffold**: Initialized TypeScript compiler settings, Jest environment, package configurations, and multi-module directory structure.
- **Traceability System**: Implemented `traceMiddleware` and `AsyncLocalStorage` to associate unique trace IDs to incoming requests and propagate them to Winston JSON log outputs.
- **Database schemas**: Created User, Meeting (with transcripts and analysis subdocuments), Action Item, and Reminder History schemas.
- **Security & User Management**: Added `bcryptjs` password hashing, JWT authorization middleware, register/login endpoints, and a custom Telegram ID linker (`PATCH /api/users/telegram`).
- **Meeting APIs**: Implemented paginated meetings list, retrieval by ID, and new meeting creation.
- **AI Meeting analysis**: Added Gemini API integration featuring structured outputs, strict system prompt instruction, and post-analysis code validations to strip hallucinated citations.
- **Action Item tracker**: Implemented creation, status updates, filtered queries, and overdue tasks filter.
- **Telegram Notification & Scheduler**: Designed cron-based runner that scans overdue actions, resolves user chat IDs, sends formatted alerts via Telegram Bot, and records status in `ReminderHistory`.
- **Interactive Documentation**: Created interactive Swagger page hosted on `/docs`.
- **System Endpoints**: Mounted `/health` status check and `/api/evaluation` candidate report.
