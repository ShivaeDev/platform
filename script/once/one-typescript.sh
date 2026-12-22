#!/bin/sh
# TypeScript 7 had a second name here, @typescript/native, from the time when `typescript` was still version 6.
# On an open branch: commit your work, run `sh one-typescript.sh` from the root of the checkout, commit, then merge main.
# Both sides then hold the same lines. Running it twice changes nothing.
set -eu
edit() { perl -0pi -e "$1" "$2"; }

edit 's/  "\@typescript\/native": npm:typescript\@[^\n]*\n//' pnpm-workspace.yaml
edit 's/ The catalog names the package twice, as `typescript` and as the alias `\@typescript\/native`, so both move in one update\.//' renovate.json
edit 's/"\@typescript\/native": "npm:typescript\@<version>"/"typescript": "<version>"/' packages/quality/README.md
edit 's/TypeScript 7 as \@typescript\/native, as/TypeScript 7, as/' packages/quality/src/test-support/repositoryStory.ts
# The new name sorts behind `effect`, and the formatter does not move keys.
edit 's/(\t+)"\@typescript\/native": ("catalog:",\n)(\t+effect: "catalog:",\n)/$3$1typescript: $2/' script/package-check/consumerDependencies.ts
edit 's/"\@typescript\/native": (`link:\$\{compiler\}`), effect: effect\.version/effect: effect.version, typescript: $1/' script/package-check/test-support/localConsumerWorkspace.ts
git grep -lF '@typescript/native' -- . ':!*CHANGELOG.md' ':!pnpm-lock.yaml' ':!script/once' ':!.changeset' | while read -r file; do
	edit 's/\@typescript\/native/typescript/g' "$file"
done
pnpm install --no-frozen-lockfile
pnpm format
