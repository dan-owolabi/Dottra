# Lessons Learned

This file is updated by Claude after every user correction. It exists to prevent repeated mistakes.
Review this file at the start of every session before writing any code.

---

## How to Use This File

- After any correction from the user, add a new entry below
- Be specific: what went wrong, what the correct pattern is
- Group by category for easy scanning
- Never delete entries — they are a permanent record

---

## Animation

_No entries yet._

## State Management

_No entries yet._

## Rendering

_No entries yet._

## Export Pipeline

_No entries yet._

## TypeScript

_No entries yet._

## Architecture Decisions

_No entries yet._

## General

### Never run `create-vite` directly in the repo root
**What happened:** `npx create-vite@latest . --overwrite` deleted CLAUDE.md, SECURITY.md, ARCHITECTURE.md, TESTING.md, CHANGELOG.md, tasks/todo.md, and tasks/lessons.md — wiping everything not in the Vite template.
**Rule:** Always scaffold into a temp folder first: `npm create vite@latest /tmp/gm-scaffold -- --template react-ts`, then manually copy only the generated files (src/, package.json, index.html, vite.config.ts, tsconfig*.json, eslint.config.js) into the repo root. Never use `--overwrite` in a directory that contains files you care about. Never run create-vite directly in the project root.

### Stray files from misplaced writes
**What happened:** `tasks/todo.md` and `tasks/lessons.md` ended up duplicated in the repo root after the scaffold destroyed the `tasks/` directory and it was recreated without the correct path.
**Rule:** After recreating `tasks/`, always verify the files land in `tasks/` and not in the root. Check with `ls` before and after.
