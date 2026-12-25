# @shivaedev/browser-check

This command is the one way to look at a running app, so no app writes a screenshot script of its own. What is right for every app is the default, and an option exists only where a person really needs the other thing: clicking through flows, a script language and a config file do not belong here. Install Chromium only when the command runs. App stories prove behavior; private apps must not pay CI minutes for browser end-to-end suites.

Prefer a small CLI over a test framework. Keep Playwright at the adapter boundary and browser lifetimes scoped. Credentials belong in the local environment and pictures in ignored local output. See the [README](README.md) for usage and the [root guidance](../../AGENTS.md) for repository rules.
