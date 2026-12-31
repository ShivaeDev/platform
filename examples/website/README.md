# @shivaedev/website

Platform's website, and the smallest app that shows most of what Platform does. The page explains Platform and stays as it is. Everybody who has it open can write and draw on it in chalk, and wipe chalk away.

```sh
cp examples/website/.env.example examples/website/.env.local
pnpm --filter @shivaedev/website dev
```

Put the output of `openssl rand -base64 32` into `BETTER_AUTH_SECRET`. Open the page in two windows and write in one.

## How it works

- **A visitor watches first.** "Give me chalk" makes a guest account in every window of the browser, with a creature that `hatch.ts` dresses at random. In your own window it is the mouse pointer, moved by the browser alone, and everybody else sees it where your saves arrive.
- **A note is one row.** Its `stage` says where it stands, and the belt at the bottom draws the same rows as the page. Each window plays the creature's flight by itself, in CSS, from what the row says. Every note is one mark on the belt, a tiny copy of what was drawn, and none are put together or left out. Words go through the queue and the check slower than their jobs, whose real times stand there.
- **Others watch a line grow.** While the chalk moves, the window sends the new points every half second, and lifting it finishes the line. They are only ever added at its end. A growing line has a small table of its own, so that each piece runs one small query in the other windows. All lines that wait go out in one save, so quick strokes never queue up.
- **The wall is read in blocks.** Notes and rubs stay for 15 minutes, however many there are. PostgreSQL counts each into a block by its id, and a window has one query for each block, so a change sends again only the block that it is in.
- **A sheet looks the same on every screen.** The page is made of sheets, and everything on one is sized by its width, so text breaks at the same words. A computer puts the sheets next to each other and a phone below each other. Chalk belongs to a sheet, and a line that goes on to the next one becomes a line of its own there.
- **Everybody sees their own rate limit.** A visitor has 40 tokens of 8 slices. Each save eats a slice, two grow back each second, and the server answers with what is left. With none left, chalk and wiper stop where the last save took them until a whole token is back, and nothing is kept for later.
- **The wiper is a line in the negative.** `rubs` holds only where the wiper went, once for all the chalk under it. Each sheet of the page is one canvas, on which the browser paints lines and rubs in the order in which they began, and a rub takes a part of whatever is there by then: three tenths, half or nearly all, by its strength. Words are text, and get the same rubs as a mask. The chalk itself stays whole, and what is drawn later is not touched. "Later" goes by when somebody began, which their page says, because saves can come in another order. A note ends once every part of it was rubbed four times lightly or once strongly, because what is left then is hardly visible.
- **Every tool is a way to paint the same row.** A line and a rub say with which of eight tools they were made, in which of three strengths, and the browser does the rest. Where a dot of spray or a star lands follows from the line itself, so every window paints the same picture. A finger and a drop of water change only how the chalk below them looks, and end no note.
- **A creature is a few words.** Its colour, coat, face, hat, wings and way of flying are columns, and `creature/` draws them as SVG.
- **The time is the server's own.** An answer says when the server sent it and the row when the save came in, so no network is in that number.
- **Two jobs move a note.** `Check` refuses links and the worst words before anybody reads them. A drawing has no words, so it skips that. `Sweep` is the janitor: each note has a job of its own that comes 15 minutes after it, and on the belt it walks there alone in its last ten seconds. While nobody writes, no job runs.
- **What a visitor wipes away stays away.** The replay of the day leaves it out, because wiping is how somebody removes what should not be read. What the janitor wiped comes back in the replay.
- **"See the code" shows the running file.** The query `source` reads it from the server's own folder.

## What it costs

One web process and one small PostgreSQL. With 30 windows open the process took 260 MB, and 300 MB while five people drew at once. The limits in [`.railway/project.ts`](.railway/project.ts) are the most that Railway can charge for.

## Where it runs

It runs on Railway at <https://platform.shivae.dev>. A push to `main` that changes `examples/website` deploys it, with the packages as they are then. After a change in `.railway`, run `railway config plan` and then `railway config apply` in this folder, with `NODE_OPTIONS=--conditions=@shivaedev/source` so that the packages need no build.

## Fonts

`public/chalk.woff2` is Gochi Hand and `public/page.woff2` is Bricolage Grotesque, both under the SIL Open Font License 1.1.
