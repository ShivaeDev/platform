# Discord

For someone whose story is about a Discord bot. `fakeDiscord` is Discord's REST API and its gateway on this machine. It keeps guilds, channels and messages as Discord does and answers with Discord's own error codes, so the bot runs its real client:

```ts
import { fakeDiscord } from "@shivaedev/test-kits/discord/fake.ts";

const discord = yield* fakeDiscord();
```

Give the client the token `story-discord-token`, provide `DiscordConfig` with `{ apiUrl: discord.server.url }`, and `discord.gateway.transport` as its `GatewayTransport`. The bot is `discord.bot`. Any other token gets 401, unless `acceptToken(token)` lets it in.

## Set the scene

In the kit's traits, fill the server with `addUser`, `addGuild`, `addChannel`, `addRole`, `addMember` and `addThread`. What the fake does not know answers 404 with Discord's code, such as `Unknown Member`.

`addMessage` writes a message of somebody else, with its attachments and reactions. Ids carry the time, as on Discord: name only `sentAt` and the message gets an id for that time; name both and the id decides its place in the history. What the bot sends later is newer than all of them. For a webhook's message, name the webhook with `addUser` and use it as the author.

## Somebody uses the bot

`interact(seed)` sends the bot an interaction, such as a slash command or a button, over the gateway. The bot can answer once, edit its answer and follow up. An answer that was deferred as private stays private, whatever a later edit says.

`gateway.dispatch(type, data)` sends any other event.

## Read what the bot did

- `messagesIn(channelId)` lists the channel's messages, oldest first.
- `rolesOf(guildId, userId)` lists a member's roles.

They read the fake directly and make no request. Each fails the story when the fake does not know the channel or member.

## Discord refuses

These last until you yield the `lift` that they return:

| Call                           | What the bot meets                                                                                                                  |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `denyChannel(id)`              | `Missing Access` to the channel, its history and its messages. With an archived thread's id, a thread whose messages it cannot read |
| `denyMemberList(guildId)`      | `Missing Access` to the guild's member list                                                                                         |
| `refuseDirectMessages(userId)` | `Cannot send messages to this user`                                                                                                 |

Discord's own limits hold without a call: empty messages, embeds that are too long, a reply to a message that is gone and an edit of somebody else's message are refused. For a rate limit, script the answer on `discord.server`, which has the controls of [`fakeHttpService`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/http.md#play-an-outside-service).

## The connection breaks

`gateway.drop(code?)` cuts the connection, and what is dispatched meanwhile is replayed when the bot resumes. `gateway.invalidate(resumable)` tells the bot that its session is invalid and whether it may resume. When the client closes with 1000 or 1001 the session ends, as on Discord, and a later resume is refused. `gateway.unreachable(count)` refuses the next connections. Let the time between attempts pass on the story's clock. `gateway.frames`, `closeCodes` and `urls` show what the bot sent.
