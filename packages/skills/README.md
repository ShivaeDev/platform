# @shivaedev/skills

Instructions for coding agents, copied into your repository as ordinary files. An agent in a cloud session reads them there, without a plugin or a setup of its own.

## Choose and copy

Name the ones you want in `package.json`:

```json
{
	"shivaedevSkills": ["build-an-app", "design-a-screen", "look-into-production", "story-testing", "worth-it"]
}
```

| Skill                                                                                                                          | What an agent learns from it                                                    |
| ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| [`story-testing`](https://github.com/ShivaeDev/platform/blob/main/packages/skills/skills/story-testing/SKILL.md)               | which tests are worth writing, and how to write and review them                 |
| [`build-an-app`](https://github.com/ShivaeDev/platform/blob/main/packages/skills/skills/build-an-app/SKILL.md)                 | how to turn a wish in somebody's own words into an app, and what to ask         |
| [`design-a-screen`](https://github.com/ShivaeDev/platform/blob/main/packages/skills/skills/design-a-screen/SKILL.md)           | what comes first on a screen, which control does which job, and what to look at |
| [`look-into-production`](https://github.com/ShivaeDev/platform/blob/main/packages/skills/skills/look-into-production/SKILL.md) | where to look when a running app misbehaves, and what needs the owner's yes     |
| [`worth-it`](https://github.com/ShivaeDev/platform/blob/main/packages/skills/skills/worth-it/SKILL.md)                         | whether a guard, a retry, an option or a test is needed at all                  |
| [`write-repo-docs`](https://github.com/ShivaeDev/platform/blob/main/packages/skills/skills/write-repo-docs/SKILL.md)           | what belongs in a README, a CLAUDE.md or a skill, and what to leave out         |
| [`pr-description`](https://github.com/ShivaeDev/platform/blob/main/packages/skills/skills/pr-description/SKILL.md)             | the title and the text of a pull request                                        |
| [`visual-pages`](https://github.com/ShivaeDev/platform/blob/main/packages/skills/skills/visual-pages/SKILL.md)                 | reports and other HTML pages that answer in figures, not in prose               |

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
