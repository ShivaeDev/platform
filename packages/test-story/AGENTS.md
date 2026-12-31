# @shivaedev/test-story

You are changing the package that lets a test read like a short English story while it runs the real engine. When agents write most of the code, test files grow into hundreds of lines no human reads: each rebuilds its setup by hand or mocks what was too much work to build, so nobody can see what is actually tested. This package shifts the balance. Writing a story test is less work for an agent than writing the slop, every story runs the whole engine and so checks what a mock would have skipped, and a spec holds only what is specific to its test, so a human reviewer reads it in seconds and a sloppy test stands out.

## Which way to lean

When goals conflict, they win in this order:

1. **The spec reads as a story.** A spec names traits and verbs in domain words and holds nothing else. Specs never write state by hand; setup belongs to kit traits and changes go through verbs. Readouts return values and specs state expectations. Any API that makes a spec longer or adds plumbing to it loses, even if it saves the kit author work.
2. **The real engine runs.** The package never encourages a fake engine or a mocked step. Application stories follow the [story-testing skill](../skills/skills/story-testing/SKILL.md), including its distinction between faked preconditions and behaviour driven from outside. Keep that skill as the source of the story-writing rules; the README and the guides explain the package's API.
3. **One definition per engine.** The kit owns the plumbing every engine shares, down to the test's `it` and the genre in its name; the engine's author fills in hooks and every type is inferred from them. There is one implementation, built on Effect, and an engine that needs no Effect plugs in with plain functions. Add a hook only when two real engines need it.
4. **The failure fixes itself.** A failure carries everything an agent needs to find and fix the cause without rerunning anything.
5. **Small and native.** Vitest and Effect stay visible; the package wraps them thinly.

## The runner below the stories

`src/server/runner/` runs an Effect as a Vitest test, and `storyIt` is built on it. Every tester composes `makeEffectIt` instead of copying its lifetimes or clocks. The Layer belongs to a test file and closes before that file completes; what a body opens belongs to its one test. An `it` that takes no kit is not offered: a test is a story, or a plain Vitest test in a `.unit` file.

## Writing the kit's own stories

The package's own kits in `src/test-support/` follow the skill's [rules for verbs and readouts](../skills/skills/story-testing/kits.md#what-goes-where) exactly as an application kit must, because the guides teach from them. A fixture that runs a whole scenario in one verb, hides an assertion or relies on an engine default teaches every reader that shape.

## Failure messages are for agents

Every error and every failure appendix is written for an agent that may never have heard of this package and wants to fix the test, in the spirit of the Rust compiler:

- The first line says what went wrong, in the engine's own words, with the data that pins it down.
- A `help:` line says what this kind of failure means and what to change, in one or two sentences, so an agent new to the package can act and one used to it can skip it.
- Point at places: the spec line where the story stopped, the kit that defines the traits, the command that reruns the test. One location, where it matters, beats one on every line. Prefer what is cheap and reliable, such as matching the spec's path in a stack, over machinery that parses or guesses.
- Show the state, never `[object Object]`. Render a thrown string, plain object or tagged error by its content, and when something is too large to print, write it to a file and name the file.
- Stay short and fit a terminal. A failure that a CI log shows must be enough to reproduce and fix the test locally, nothing in it should repeat on every failure that an agent does not need, and what the package prints breaks at 120 columns, except the story's own lines.

## What it will not do

- Run without Vitest, or print a failure anywhere but the failing test's own error.
- Own any application's traits, verbs or steps; they belong to the application's `test-support/`.
- Mock the application's own code, or help a test reach into an engine's internals. A fake belongs only at a true external boundary, and the kit's `create` is where it is wired in.
- Let an engine bypass the kit. An engine that does not fit the kit's hooks changes them; a story is slower than a mocked unit test, and engines stay fast enough to step instead of being faked.
