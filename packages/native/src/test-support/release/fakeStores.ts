// Loaded before the command, so that what it sends to a store reaches the story that its own address names. Nothing else leaves the computer.
const world = new URL(import.meta.url).searchParams.get("world");
const send = globalThis.fetch;

globalThis.fetch = (input, init) => send(`${world}/store/${new Request(input, init).url.replace("https://", "")}`, init);
