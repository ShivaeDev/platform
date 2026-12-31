---
name: design-a-screen
description: "Use this skill before you build or change a screen of an app on Platform, and when somebody says that a screen looks bad, crowded, empty or unclear. It covers what comes first on a screen, which control does which job, phones, and the states that people forget."
metadata:
  author: marvin-bitterlich
  user-invocable: "true"
---

# Design a screen

A good screen answers one question and offers one next step. Everything else on it is quieter. The controls of `kit` already bring touch sizes, focus, dark mode and waiting, so your work is what stands where, and what you leave out.

## Before you write it

Finish this sentence: "Ada opens this to …, and then she …". The first half is what she must see without scrolling. The second half is the one filled button. If the sentence has an "and" in its first half, you have two screens.

Take the words from her life. The title says what this is ("Friday's climb"), never what the software calls it ("Trip details"). A button says what happens: "Add milk", not "Submit".

## Which part does which job

| She wants to                                  | Use                                                                                                         |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| look through things and open one              | `List` with `ListLink`                                                                                      |
| sort, search or tick many rows with columns   | `table`. On a phone people read rows, so choose the two or three columns that count                         |
| see one thing with its details                | A page with a title, the details, and what she can do last                                                  |
| add something short that belongs to this page | A form in the page, or a `Dialog` when it has more than about three fields                                  |
| tick things off, such as milk                 | A `Checkbox` at the start of the row, so that the thumb does not meet the button that removes it at the end |
| change one setting                            | `Switch` or `Choices` in a `List`. It saves at once, without a Save button                                  |
| do something rare or final                    | A `Menu` item, or the last row of a list. Red, with `asks`, only if it cannot come back                     |
| understand a development over time            | `chart`, with the number that matters written above it                                                      |

One `default` button for each screen. The others are `secondary`, `outline` or `ghost`. When everything is loud, she reads all of it to find the one thing she came for.

## The phone first

Most people open it on a phone, with one thumb. Build for 390 pixels, then let the computer have more room: a wider list, or the details beside it, never the phone's column stretched to 1400 pixels. Text to read stays below about 70 characters a line.

An app that people open several times a day, with two to four main pages, gets those pages as tabs at the bottom of the phone, where the thumb is. The starter's Menu button suits an app with more pages that are opened less often. When you add tabs, move the notices in `src/client/app.ts` above them, and keep the end of each page clear of them.

## The states that people forget

- **Nothing there yet.** This is the first thing every new person sees. `EmptyState` says what will be here and holds the button that adds the first one.
- **A lot there.** Look at it with two hundred rows, which the seed can add in a loop, and with a title of eighty letters that takes two lines on a phone. Load long lists in pages.
- **Nobody else is there yet.** In an app for several people, the first one is alone. Show them how to invite the others on the page that they look at anyway.
- **Somebody else changes it.** Lists update by themselves. Something she is about to press must not jump away from her finger, so new rows go where they do not push the others, or are announced.
- **She may not do it.** Leave the control out. When she would wonder where it is, show it `disabled` with the reason.

Loading, a failed read and a failed press are drawn for you. Do not build them again.

## Space and look

Group by distance: little space inside a group, clearly more between groups. That does most of what boxes and lines are used for, so put a `Card` around something only when it stands beside other things of its kind.

Use three sizes of text on a screen at most, and the colours that `src/client/main.css` names. A colour means one thing. Never let it be the only sign: a red number also gets a word or an icon.

## Look at it

```sh
pnpm db:seed
pnpm browser-check --page /trips --as user@demo.test
```

Run it beside `pnpm dev`, open the pictures of the phone and of the computer, and ask yourself about each:

1. What do I see first? Is it the answer she came for?
2. Can I find the next step within a second?
3. What could go without anybody missing it? Take it out.
4. Is anything cut off, touching an edge, or alone in a large empty area?
5. Does it look right empty, full and in the light theme (`--light`)?

Change it and look again. Two rounds are normal. A screen that you never looked at is not finished.
