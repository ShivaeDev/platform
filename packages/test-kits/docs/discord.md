# Discord

For someone whose story is about a Discord bot. `fakeDiscord` is Discord's REST API and its gateway on this machine. It keeps guilds, channels and messages as Discord does and answers with Discord's own error codes and limits, so the bot runs its real client:

```ts
import { fakeDiscord } from "@shivaedev/test-kits/discord/fake.ts";

const discord = yield* fakeDiscord();
```

Give the client the token `story-discord-token`, provide `DiscordConfig` with `{ apiUrl: discord.server.url }`, and `discord.gateway.transport` as its `GatewayTransport`. The bot is `discord.bot`.

## Set the scene

In the kit's traits, fill the server with `addUser`, `addGuild`, `addChannel`, `addRole`, `addMember` and `addThread`. What the fake does not know answers 404 with Discord's code, such as `Unknown Member`.

`addMessage` writes a message of somebody else. Ids carry the time, as on Discord: name only `sentAt` and the message gets an id for that time. For a webhook's message, name the webhook with `addUser` and use it as the author.

## Somebody uses the bot

`interact(seed)` sends the bot an interaction, such as a slash command or a button, over the gateway. `gateway.dispatch(type, data)` sends any other event.

`messagesIn(channelId)` and `rolesOf(guildId, userId)` read what the bot did, without a request.

## Discord refuses

`denyChannel(id)`, `denyMemberList(guildId)` and `refuseDirectMessages(userId)` last until you yield the `lift` that they return. With an archived thread's id, `denyChannel` is a thread whose messages the bot cannot read. For a rate limit, script the answer on `discord.server`, which has the controls of [`fakeHttpService`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/http.md#play-an-outside-service).

## The connection breaks

`gateway.drop(code?)` cuts the connection, and what is dispatched meanwhile is replayed when the bot resumes. `gateway.invalidate(resumable)` tells the bot that its session is invalid, and `gateway.unreachable(count)` refuses the next connections. The bot waits between its attempts, so let that time pass on the story's clock.
