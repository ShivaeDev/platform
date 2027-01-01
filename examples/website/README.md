# @shivaedev/website

Platform's website, and the smallest app that shows most of what Platform does. It begins as a calm page with three scenes that people play with. The flower in the last one lets them in on a secret: the whole page is live, and everybody can write and draw on it in chalk, and wipe chalk away.

```sh
cp examples/website/.env.example examples/website/.env.local
pnpm --filter @shivaedev/website dev
```

Put the output of `openssl rand -base64 32` into `BETTER_AUTH_SECRET`. Open the page in two browsers, draw a flower in each and go down to the secret.

## How it works

- **The page is a chain of three scenes.** In the first one people ask for things and watch them grow, in the second they send in Quality against the bugs of an agent, and in the third they draw a flower. `scenes/` has a folder for each. One prompt runs through them: the first scene fills it, the flower in the second is named after it, and the last one hands it over.
- **The page is there before its script.** The build writes it as finished HTML, as a stranger sees it, and what is live arrives once it is open. So nothing in its first picture may read `window` or need an answer. `public/share.png` is what a chat shows for a link.
- **A scene shows and hardly tells.** A new sentence has to replace one. Yellow is the visitor or something to press, orange is their agent, and violet is a bug. The drawings lie in `public/art.svg`, most of them where they stand in their scene, and `art(h, name)` puts one there.
- **The bugs are a small simulation.** `stepped` moves the whole second scene on by one frame, without any clock or chance of its own, so a test can play it. Who has asked their system for less motion gets still pictures of it instead.
- **The flower is real.** Drawing one makes a guest account, saves the flower and shows it to everybody, and only then the page says that this was Platform. Everybody has one flower, and drawing another one replaces it. The bed shows the newest flowers of other people.
- **The flower is the way in.** Until then the page has no tools, shows nobody's chalk and asks the server for none. The first flower makes a guest account, with a creature that `hatch.ts` dresses at random, and a moment later the ground opens below it. Reaching the secret down there brings everything to life. Who comes back as a guest has it at once. The other windows of the browser follow as soon as somebody looks at them, and no window loses what was asked for or drawn in it.
- **Nothing lies over the page on a phone but one round button.** It takes the last tool up and puts it down again, and its rim is the visitor's rate limit. Everything else to draw with opens above it. With a tool in hand a finger draws, and without one it scrolls.
- **Your own creature is the mouse pointer.** The browser alone moves it, and everybody else sees it where your saves arrive.
- **A note is one row.** Its `stage` says where it stands. Each window plays the creature's flight by itself, in CSS, from what the row says.
- **A line is many small pieces.** Each half second of it is saved with a job of its own, so the janitor takes a line the way it came: one piece after the other, each 15 minutes after it was drawn. `lines.swept` counts the pieces that are gone.
- **The tunnel shows every piece.** It draws the same rows as the page: one dot for each half second, where its age has brought it. The first and the last half minute take most of the way, so that people see them move, and in the quiet minutes between them nobody walks over who is ahead. A dot that is due waits at the end until the server says that it is gone. `tunnel/` paints it on one canvas, which rests while nobody looks.
- **The explanation waits until somebody asks.** "How does this work?" names six files and links to them.
- **Others watch a line grow.** While the chalk moves, the window sends the new points every half second, and lifting it finishes the line. They are only ever added at its end. A growing line has a small table of its own, so that each piece runs one small query in the other windows. All lines that wait go out in one save, so quick strokes never queue up.
- **The wall is read in blocks.** Notes and rubs stay for 15 minutes, however many there are. PostgreSQL counts each into a block by its id, and a window has one query for each block, so a change sends again only the block that it is in.
- **A sheet looks the same on every screen.** The page is made of sheets, and everything on one is sized by its width, so text breaks at the same words. `sheetOf` draws a part of a scene on one, and its chalk lies on another one right over it. A computer puts the sheets next to each other and a phone below each other. Chalk belongs to a sheet, and a line that goes on to the next one becomes a line of its own there.
- **Everybody sees their own rate limit.** A visitor has 40 tokens of 8 slices. Each save eats a slice, two grow back each second, and the server answers with what is left. With none left, chalk and wiper stop where the last save took them until a whole token is back, and nothing is kept for later.
- **The wiper is a line in the negative.** `rubs` holds only where the wiper went, once for all the chalk under it. Each sheet of the page is one canvas, on which the browser paints lines and rubs in the order in which they began, and a rub takes a part of whatever is there by then: three tenths, half or nearly all, by its strength. Words are text, and get the same rubs as a mask. The chalk itself stays whole, and what is drawn later is not touched. "Later" goes by when somebody began, which their page says, because saves can come in another order. A note ends once every part of it was rubbed four times lightly or once strongly, because what is left then is hardly visible.
- **Every tool is a way to paint the same row.** A line and a rub say with which of eight tools they were made, in which of three strengths, and the browser does the rest. Where a dot of spray or a star lands follows from the line itself, so every window paints the same picture. A finger and a drop of water change only how the chalk below them looks, and end no note.
- **A creature is a few words.** Its colour, coat, face, hat, wings and way of flying are columns, and `creature/` draws them as SVG.
- **The time is the server's own.** An answer says when the server sent it and the row when the save came in, so no network is in that number.
- **Two jobs move a note.** `Check` refuses links and the worst words before anybody reads them. A drawing has no words, so it skips that. `Sweep` is the janitor. While nobody writes, neither of them runs.
- **What a visitor wipes away stays away.** The replay of the day leaves it out, because wiping is how somebody removes what should not be read. What the janitor wiped comes back in the replay.

## What it costs

One web process and one small PostgreSQL. With 30 windows open the process took 260 MB, and 300 MB while five people drew at once. The limits in [`.railway/project.ts`](.railway/project.ts) are the most that Railway can charge for.

## Where it runs

It runs on Railway at <https://platform.shivae.dev>. A push to `main` that changes `examples/website` deploys it, with the packages as they are then. After a change in `.railway`, run `railway config plan` and then `railway config apply` in this folder, with `NODE_OPTIONS=--conditions=@shivaedev/source` so that the packages need no build.

## Fonts

`public/besley.woff2` and `public/besley-italic.woff2` are Besley, `public/courier.woff2` is Courier Prime, `public/chalk.woff2` is Gochi Hand and `public/page.woff2` is Bricolage Grotesque, all under the SIL Open Font License 1.1.
