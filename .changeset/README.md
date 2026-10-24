# Changesets

Every package and app here is private, so nothing is published — but the versions are still real:
`@repo/*` packages change together with the apps that bundle them, and the changelog is the record
of what moved.

```powershell
pnpm changeset            # describe the change; pick the packages and bump kinds
pnpm version-packages     # apply the pending changesets (updates versions + CHANGELOGs)
```

Commit the generated `.changeset/*.md` files with the change itself; run `version-packages` in its
own commit when the batch is ready (PLAN.md Phase 5).
