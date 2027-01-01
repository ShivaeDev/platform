# @shivaedev/website

Platform's website, and a small app that shows what Platform does. It opens as a calm page with three scenes. Drawing the flower in the last one makes the visitor a guest, and then the page tells its secret: all of it is live, and everybody can draw on it in chalk and wipe chalk away.

## Run it here

```sh
cp examples/website/.env.example examples/website/.env.local
pnpm --filter @shivaedev/website dev
```

Put the output of `openssl rand -base64 32` into `BETTER_AUTH_SECRET`. To see it live, open the page in two browsers and draw a flower in each.

## What to keep

- **The first seconds are an ordinary website.** Nothing live shows, and no live query runs, before the flower. The surprise depends on it.
- **The page never gets in the way.** On a phone only one round button lies over it. A scene shows and hardly tells, so a new sentence replaces one.
- **The build writes the first picture as finished HTML.** What it shows may not read `window` or wait for an answer.
- **What a visitor wipes away stays away,** in the replay too. Wiping is how people remove what nobody should read.
- **Every open query costs the server work in every window,** and every piece of a line wakes all of them. The server's one processor is full before its memory is, and `MAX_PEOPLE_AT_BOARD` is how many people it can keep up to date. Before you add a query or a save, try the page with that many guests and a few people who draw.

## Where it runs

It runs on Railway at <https://platform.shivae.dev>, as one web process and one small PostgreSQL. The limits in [`.railway/project.ts`](.railway/project.ts) are the most that Railway can charge for. A push to `main` that changes `examples/website` deploys it, with the packages as they are then.

After a change in `.railway`, run `railway config plan` and then `railway config apply` in this folder, with `NODE_OPTIONS=--conditions=@shivaedev/source` so that the packages need no build.

## Fonts

Besley, Courier Prime, Gochi Hand and Bricolage Grotesque in `public/` are under the SIL Open Font License 1.1.
