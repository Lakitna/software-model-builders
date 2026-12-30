---
description:
    'Run a standalone dependency-auditor sweep: a full or requested partial lifecycle and licence
    audit'
agent: orchestrator
---

Dispatch the `dependency-auditor` subagent in a standalone lifecycle and licence audit. Name the
requested scope, or say "full sweep" for the whole tree: outdated versions, advisories and OSV,
upgrades (patch, minor and major), adoption, retirement, catalog upkeep, dedupe and overrides,
transitive minimisation, toolchain versions, licence adherence and obligations.

The command names the scope, not the standing rules; the role definition owns the audit-kind
vocabulary and the filed-ticket shape, and the role loads
`.agents/skills/judging-dependencies/SKILL.md` and the product memory topics named in
`agent_memory/index.md` itself. Report its outcome as the sweep result, including every gap and its
unchecked scope; do not dispatch further work from it.
