---
description: 'Run a development sprint in the Orchestrator until three tickets wait in owner-review'
name: 'Sprint'
agent: 'Orchestrator'
model: 'OpenCode Go / Deepseek V4.1 Flash (opencodego)'
tools: [read, edit, search, execute, todo, agent]
argument-hint: 'What to change about this sprint (optional)'
---

Work the board until three tickets wait in `owner-review` — and at least one item in them is tagged
`subjective`. The owner is away for hours and wants a significant dent: do not stop for anything the
board can answer.
