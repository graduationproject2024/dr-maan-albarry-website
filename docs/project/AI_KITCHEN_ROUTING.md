# AI Kitchen routing

Models: Opus, Sonnet and Haiku. Fable is not used.

| Work | Model | Agent (`.claude/agents/`) |
|---|---|---|
| Search, inventory | Haiku | `code-searcher`, `asset-inventory` |
| Mechanical edits | Haiku | `mechanical-editor` |
| Plan tracking | Sonnet | `project-manager` |
| Planned implementation | Sonnet | `implementer` |
| Publication research | Sonnet | `research-specialist` |
| Tests | Sonnet | `test-runner` |
| Review of Opus work | Sonnet | `cross-model-reviewer` |
| Architecture | Opus | `principal-architect` |
| Visual direction | Opus | `creative-director`, `frontend-specialist` |
| 3D, anatomy, cameras | Opus | `medical-3d-specialist` |
| Lens optics | Opus | `lens-optics-specialist` |
| Hard bugs | Opus | `bug-specialist` |
| Security | Opus | `security-auditor` |
| Review of Sonnet work | Opus | `reviewer` |
| Final acceptance | Opus | `acceptance-auditor` |

Raise effort before switching model. Escalate after one failed approach. Parallel writers work in separate worktrees and never touch the same files. Worktrees use short paths under `C:\w\` because of the Windows path-length limit.
