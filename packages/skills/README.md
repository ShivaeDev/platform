# @shivaedev/skills

Instructions for coding agents, copied into your repository as ordinary files. An agent in a cloud session reads them there, without a plugin or a setup of its own.

## Choose and copy

Name the ones you want in `package.json`:

```json
{
	"shivaedevSkills": ["build-an-app", "design-a-screen", "look-into-production", "story-testing", "worth-it"]
}
```

Each folder in [`skills`](https://github.com/ShivaeDev/platform/tree/main/packages/skills/skills) is one, and its description says when an agent loads it. A new app has the five above. `write-repo-docs`, `pr-description` and `visual-pages` are about how you write for people, so look at them before you choose them.

```sh
pnpm exec shivaedev-skills sync
git add --all .agents/skills .claude/skills
```

The files are in `.agents/skills`, and links in `.claude/skills` lead to them. Commit both. Your own skills can stand beside them; `sync` stops instead of replacing a folder that it did not write.

Run `sync` again when you change the list or update this package. It replaces its copies, also edited ones, and removes what you took off the list.

## Notice an old copy

```sh
pnpm exec shivaedev-skills check
```

It fails when a copy was edited, is missing, or comes from another version than the installed one. Put it into your lint or CI. Quality leaves the copies alone, and another formatter should too, because a reformatted copy counts as edited.

**After a merge conflict in `.shivaedev-skills.json`,** the record of what was copied, delete that file and the shared folders beside it, then run `sync`.

## Install

New apps have it already. Elsewhere:

```sh
pnpm add --save-dev @shivaedev/skills @effect/platform-node @effect/platform-node-shared effect
```
