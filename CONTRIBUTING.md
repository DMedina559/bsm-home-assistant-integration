# Contributing to BSM Home Assistant Integration

Thank you for contributing to `bsm-home-assistant-integration`!

## Getting Started

Python 3.14 with pip 25.1 or newer (integration tests & linting):

```bash
python -m venv .venv
source .venv/bin/activate  # On Windows PowerShell: .venv\Scripts\Activate.ps1
python -m pip install --group dev
pre-commit install
```

Node.js (Lovelace cards and the frontend pre-commit hook — Node.js 22.12+):

```bash
npm ci
```

## Architecture & Standards

- **Separation of responsibilities**:
  - `custom_components/` owns the Home Assistant config flow, coordinator, entities, and services, communicating with BSM via `bsm-api-client`.
  - `frontend/` owns the Lit-based Lovelace cards and card editors.
- **Built card assets**: Never hand-edit compiled card bundles; edit `frontend/` source files and rebuild with `npm run build`.
- **Formatting, linting & typing**: Python code must pass `black`, `isort`, `flake8`, and `mypy` via pre-commit; frontend code must pass the `frontend-prettier` hook, which runs `npm run format:check` using the locked npm dependencies.
- **Edge cases & reliability**: Account for unreachable hosts, auth failures, partial coordinator data, entity unavailability/recovery, reload/unload cleanup, and card editor validation. Never weaken dependency pins or commit real tokens, credentials, or Home Assistant secrets.

## Testing & Validation

**Prefer integration tests where possible** (exercising Home Assistant config-entry setup, coordinator updates, entity/service flows in `tests/`, and Playwright browser tests for Lovelace cards), supplemented by focused unit tests (`frontend/test/*.test.js` and `pytest`) for pure logic and edge cases.

```bash
pre-commit run --all-files
pytest
npm run check:build
npm run format:check
npm test
```

## AI-Assisted Contributions

AI tools are allowed when contributing to this repository, provided the following boundaries are respected:

- **Full contributor ownership**: You are responsible for every line of code, test, and documentation you submit.
- **Read and understand everything**: Review all AI-generated code line by line and be able to explain how it works during PR review.
- **Verify locally**: Run Python and card checks, tests, and real integration/card behavior locally yourself before opening a PR.
- **Keep changes focused**: Avoid unreviewed bulk changes or speculative refactors outside the scope of your PR.
- **Disclosure & clean history**: Note substantial AI assistance in the PR description when helpful for reviewers, and never include chat transcripts or prompt-specific language in commits, code comments, docstrings, or docs.
- **Licensing & security**: Respect project licensing and never include real credentials, tokens, or private data in prompts or submitted files.

## Pull Requests & Commits

- Branch from `dev` (`feature/...`, `fix/...`) and target `dev`.
- Prefer smaller, focused, logical commits over a single monolithic commit that bundles everything at once; each commit should represent one coherent unit of change.
- Format commit messages and PR titles using [Conventional Commits](https://www.conventionalcommits.org/): `<type>(<optional-scope>)<!>: <lowercase concise summary>` (use `!` for breaking changes).
- Structure PR descriptions with `## Summary`, `## Breaking Changes` (when applicable), and `## Verification`.
- Keep commits, PRs, comments, and docs strictly about what the code changes do and why.
