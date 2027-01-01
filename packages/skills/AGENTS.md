# @shivaedev/skills

The shared agent skills, and the way they reach a repository. Agent environments do not reliably load a plugin or follow a link, above all in a cloud checkout, so a skill arrives as an ordinary committed file. A dependency brings the version, `sync` makes the copy that people review, and `check` shows drift.

1. **The files are the delivery.** A plugin, a machine's setup or the Claude link never becomes the only way to the content. This is no plugin manager.
2. **A repository's own skills are never touched.** The manifest names what `sync` wrote. It refuses a collision before it changes anything.
3. **Improve a shared skill here,** never in a copy. Other repositories read it without this one at hand, so a link out of the skill's folder is a full URL.
4. **Platform's own agents load every shared skill.** Links in `.agents/skills` and `.claude/skills` at the root lead here, so this repository has no copy and never runs `sync`. A new skill gets both links.
