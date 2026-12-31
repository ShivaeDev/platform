---
name: build-an-app
description: 'Use this skill when somebody describes an app or a larger feature in their own words and wants it built on Platform: "make me an app where …", "we need something for …", "add sharing". It turns the wish into modules, screens and rules about who sees what, and decides what to ask and what to settle yourself.'
metadata:
  author: marvin-bitterlich
  user-invocable: "true"
---

# Build what they described

They told you about their life, not about software: a club that books courts, two people who share a shopping list. They chose Platform so that nobody has to discuss how it is built. So you never ask about the database, the look of the code, the tests or the libraries. You ask about their life, and only where a wrong guess would be expensive.

## 1. Write down what you understood

Before you open a file, answer four questions in a few lines, in their words:

1. **Who are the people?** Name them and give each an ordinary day: Ada adds milk while Ben stands in the shop.
2. **What do they keep?** The two to five things, such as lists, items and members. These become your modules and tables.
3. **Whose is each thing?** One person's, a group's or everybody's. **This is the decision that hurts most when it is wrong,** because tables, queries and invitations all follow from it. If they said "we", it belongs to a group.
4. **What has to happen by itself?** A reminder, a mail, a number that is worked out. These are jobs.

## 2. Ask at most two questions

Ask when both hold: their words leave it open, and changing it later would lose data or rebuild the app. "Does a trip belong to one group, or can several plan it together?" passes. Colours, names of buttons, the order of a list and whether there is an archive do not: decide, and say what you chose.

Do not wait for the answer with everything else. Start with what holds either way.

## 3. Build one thing a person does, from the table to the screen

Take the first thing on the ordinary day, build it completely, and use it before you start the next one. An app with one thing that works can be shown. Five half-finished ones cannot.

`pnpm dlx @shivaedev/create-app resource <name>` writes the first version of a module, and `node_modules/@shivaedev/platform/docs/add-a-feature.md` goes on from there. Its rows belong to one person. When things belong to a group, `share-with-a-group.md` beside it replaces most of what the command wrote: it has the members, the invitation, the page that joins, and what somebody without a group sees.

Before you write something general, such as a file upload, a limit or a schedule, look into `node_modules/@shivaedev/platform/docs/README.md`. It names the package that does it. When none does, say so, and build the small version for this app.

Read the notes module of the starter before you delete it, above all `test-support`. It shows how a story has one person at the screen and a second one elsewhere.

Replace what the starter only shows as an example: the notes, the placeholder texts on the public pages, the name and the icon.

## 4. Use it like they will

Let the seed make two people who share something and one who has nothing yet. Then run `pnpm dev` and do what Ada and Ben do, each in a window of their own, one of them as a phone. Look at every screen with `pnpm browser-check`. Try what must not work as well: Ben opens the address of a list that is Ada's alone.

Write a story for each thing a person does, with the `story-testing` skill, and finish with `pnpm ready`.

## 5. Show it

Say how to open it and what to try first. Then the decisions you took that they may see differently, one line each, and what is not there yet. Leave out how it is built, unless they ask.
