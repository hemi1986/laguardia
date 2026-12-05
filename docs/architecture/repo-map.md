# Repository map

> Generated from the repository's manifests by `repo-map.ts` – **do not edit manually**. Refresh with
> `node .claude/skills/adopt/scripts/repo-map.ts`.

- **Tooling:** none (single package)
- **Workspaces:** –
- **Packages:** 1 (1 app/service, 0 libraries)
- **Adopted:** 1 of 1
- **Tool graph:** manifests only

## Packages

| Package | Path | Kind | Role | Language | Depends on | Used by | Adopted |
|---|---|---|---|---|---|---|---|
| laguardia | `.` | app | domain | TypeScript | – | – | yes |

## Slice suggestions (shared concepts)

Files that share a concept stem or a table across layers. These are suggestions – confirm the scope with the user.

| Concept | Layers | Files | Tables | Why | Adopted |
|---|---|---|---|---|---|
| file | (team), ., _actions, api, components, drizzle, e2e, m, modules, photo, platform, src, test-support, upload | 276 | `file` | 14 layers: (team), ., _actions, api, components, drizzle, e2e, m, modules, photo, platform, src, test-support, upload; table file; 276 files | – |
| account | (team), _actions, api, e2e, m, modules, platform, scripts, src, test-support | 125 | `account` | 10 layers: (team), _actions, api, e2e, m, modules, platform, scripts, src, test-support; table account; 125 files | – |
| session | (print), (team), _actions, api, e2e, logo, m, modules, platform, src | 151 | `session` | 10 layers: (print), (team), _actions, api, e2e, logo, m, modules, platform, src; table session; 151 files | – |
| team | (team), _actions, drizzle, e2e, modules, platform, src, test-support | 28 | `team_member` | 8 layers: (team), _actions, drizzle, e2e, modules, platform, src, test-support; table team_member; 28 files | – |
| machine | (team), drizzle, e2e, modules, platform, test-support | 51 | `machine_model_category_change` | 6 layers: (team), drizzle, e2e, modules, platform, test-support; table machine_model_category_change; 51 files | – |
| maintenance | (team), drizzle, e2e, modules, platform, test-support | 25 | `maintenance_task_machine` | 6 layers: (team), drizzle, e2e, modules, platform, test-support; table maintenance_task_machine; 25 files | – |
| work | (team), api, drizzle, e2e, modules, src | 26 | `ai_work_hold` | 6 layers: (team), api, drizzle, e2e, modules, src; table ai_work_hold; 26 files | – |
| dashboard | (team), drizzle, e2e, modules, platform | 10 | `dashboard_visit` | 5 layers: (team), drizzle, e2e, modules, platform; table dashboard_visit; 10 files | – |
| defect | (team), drizzle, e2e, modules, test-support | 33 | `defect_work_log_entry` | 5 layers: (team), drizzle, e2e, modules, test-support; table defect_work_log_entry; 33 files | – |
| legal | (team), drizzle, e2e, modules, src | 13 | `legal_texts` | 5 layers: (team), drizzle, e2e, modules, src; table legal_texts; 13 files | – |
| museum | (team), drizzle, e2e, modules, src | 18 | `museum_logo` | 5 layers: (team), drizzle, e2e, modules, src; table museum_logo; 18 files | – |
| pending | api, drizzle, platform, test-support, upload | 9 | `pending_upload` | 5 layers: api, drizzle, platform, test-support, upload; table pending_upload; 9 files | – |
| problem | (team), drizzle, modules, platform, test-support | 24 | `problem_report` | 5 layers: (team), drizzle, modules, platform, test-support; table problem_report; 24 files | – |
| setting | (team), drizzle, e2e, modules, platform | 17 | `ai_settings` | 5 layers: (team), drizzle, e2e, modules, platform; table ai_settings; 17 files | – |
| repair | (team), e2e, modules, platform, test-support | 14 | – | 5 layers: (team), e2e, modules, platform, test-support; 14 files | – |
| assessment | (team), _actions, e2e, modules | 20 | `ai_assessment` | 4 layers: (team), _actions, e2e, modules; table ai_assessment; 20 files | – |
| entry | (team), drizzle, modules, platform | 16 | `ai_index_entry` | 4 layers: (team), drizzle, modules, platform; table ai_index_entry; 16 files | – |
| event | (team), drizzle, modules, platform | 14 | `event_journal` | 4 layers: (team), drizzle, modules, platform; table event_journal; 14 files | – |
| proposal | (team), drizzle, e2e, modules | 21 | `ai_model_proposal` | 4 layers: (team), drizzle, e2e, modules; table ai_model_proposal; 21 files | – |
| address | (team), platform, src, upload | 7 | – | 4 layers: (team), platform, src, upload; 7 files | – |

Adopt a concept slice with:

```bash
node .claude/skills/adopt/scripts/slice.ts --cluster <name>
node .claude/skills/adopt/scripts/repo-map.ts --adopt-slice <name>
```

## Commands

| Scope | Command |
|---|---|
| Install | `npm install` |

## Adoption ranking

| # | Package | Score | Why |
|---|---|---|---|
| 1 | `.` (laguardia) | 0.70 | 3041 changed files in recent history; app |

## Suggested first slice

- **Concept:** `file` – (team), ., _actions, api, components, drizzle, e2e, m, modules, photo, platform, src, test-support, upload (276 file(s))
  Start with `node .claude/skills/adopt/scripts/slice.ts --cluster file`.
- **Package:** root package (laguardia)

Adopt one concept or domain plus at most one shared library per session. Then mark it adopted:

```bash
node .claude/skills/adopt/scripts/repo-map.ts --adopt-slice file
node .claude/skills/adopt/scripts/repo-map.ts --adopt .
```
