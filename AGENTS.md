# BSM Home Assistant Integration — Agent & Contributor Guide

Follow [CONTRIBUTING.md](CONTRIBUTING.md) when modifying this repository.

This repository contains the Home Assistant custom integration (`custom_components/`) and custom Lovelace cards (`frontend/`).

## Architecture & Separation of Responsibilities

- **Python integration (`custom_components/`)**: Config flow, coordinator polling/updates, entity platforms, and service actions. Communicate with BSM exclusively through `bsm-api-client`; keep business/API logic out of entity presentation.
- **Frontend cards (`frontend/`)**: Lit-based Lovelace UI components and card editors consuming Home Assistant state/services and the shared `@bedrock-server-manager/*` packages.
- **Compiled card assets**: Never hand-edit compiled card bundles; edit source files under `frontend/` and rebuild with `npm run build`.

## Code Quality, Edge Cases & Standards

- Inspect existing coordinators, entities, and card components before editing.
- Account for edge cases: unreachable BSM hosts, expired/invalid credentials, missing or offline servers, partial coordinator payloads, entity unavailability/recovery, config-entry reload/unload cleanup, and Lovelace card editor validation.
- **Python**: Format and typecheck with `black`, `isort`, `flake8`, and `mypy` (configured in `.pre-commit-config.yaml`). Write concise native Sphinx/reStructuredText docstrings for public helpers and non-obvious behavior.
- **Frontend**: Format with `prettier` (`npm run format:check`).
- Never weaken dependency pins, and never commit real credentials, tokens, URLs, or Home Assistant secrets.

## Testing & Verification

- **Prefer integration tests where possible** (exercising Home Assistant config-entry setup, coordinator updates, entity/service flows in `tests/`, and Playwright browser tests for Lovelace cards), supplemented by focused unit tests (`frontend/test/*.test.js` and `pytest`) for pure logic and edge cases.
- Run before submitting:

```sh
pre-commit run --all-files
pytest
npm run check:build
npm run format:check
npm test
```

## Git, Commits & Pull Requests

- Branch from `dev` (`feature/...`, `fix/...`) and target `dev`.
- Prefer smaller, focused, logical commits over a single monolithic commit that bundles everything at once; each commit should represent one coherent unit of change.
- Use Conventional Commits for commit messages and PR titles (`<type>(<optional-scope>)<!>: <lowercase concise summary>`), with `!` for breaking changes.
- Format PR descriptions with `## Summary`, `## Breaking Changes` (when applicable), and `## Verification` (exact commands run).
- Keep commits, PRs, code comments, docstrings, and docs strictly about what the code changes do and why — never include chat-specific language or internal tracking references.
