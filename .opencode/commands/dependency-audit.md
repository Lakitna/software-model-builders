---
description:
    'Run a standalone dependency-auditor sweep: a full or requested partial lifecycle and licence
    audit'
agent: orchestrator
---

Dispatch the `dependency-auditor` subagent in a standalone lifecycle and licence audit. Name the
requested scope, or say "full sweep" for the whole tree: outdated versions, advisories and OSV,
upgrades, adoption, retirement, catalog upkeep, dedupe and overrides, transitive minimisation,
toolchain versions, licence adherence and obligations.

The command names the scope, not the standing rules; the role loads
`agent_memory/useful_dependencies.md`, `agent_memory/dependencies.md`, `agent_memory/licensing.md`
and `agent_memory/monorepo.md` itself. Report its outcome as the sweep result, including every gap
and its unchecked scope; do not dispatch further work from it.
