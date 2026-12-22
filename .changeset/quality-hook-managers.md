---
"@shivaedev/quality": minor
---

### Breaking

- In a linked worktree, a pre-commit hook that another hook manager writes has to start Quality at the top of the repository. Quality no longer looks for the top itself when such a hook starts it in a package folder or with a separate git directory. The hook that `quality hooks install` writes needs no change.
