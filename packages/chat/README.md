# @shivaedev/chat

Conversations for an app on Effect UI: with an agent whose answers stream in, or with somebody whose messages your server keeps. It needs only Effect and `@shivaedev/kit`.

## Talk to an agent

```ts
import { AgentChat } from "@shivaedev/chat/AgentChat.ts";
import { agent } from "@shivaedev/chat/agent.ts";

const Help = agent("Help", "/api/help");

// in a view
h.main(h.h1("Help"), AgentChat(h, Help));
```

The name is what people read: "Help is writing…". The person can stop the answer, try again after a failure, and leave the page while it goes on. The conversation lives as long as the app is open, or until they sign out. **Nothing stores it**, so one that should be there tomorrow is a [`Chat`](#show-messages-that-your-server-keeps) whose messages your server keeps.

An agent with tools draws their answers in the view, like the columns of a table:

```ts
const Guide = agent("Guide", "/api/guide", {
	browser: inBrowser(PageTools, {
		measure: Effect.fnUntraced(function* ({ stages }, tells: Tells<{ readonly done: number }>) {
			const { distance } = yield* Routes;
			return yield* Effect.forEach(stages, (stage, done) => Effect.andThen(tells({ done }), distance(stage)));
		}),
	}),
	tools: GuideTools,
});

AgentChat(h, Guide, { empty: "Where do you want to go?", forwardedProps: { model }, suggests: ["Somewhere flat"] }, (tool) => [
	tool.findRoutes(({ params, result }) => Table(h, result, { label: params.region }, (column) => [column.name("Route"), column.km("Distance")])),
	tool.measure(({ result }) => `${result.length} stages measured`, { running: ({ progress }) => `Stage ${progress?.done ?? 0}` }),
]);
```

- `tools` is the server's `Toolkit`. A call without a drawing, and one that failed, shows as one line with the tool's `Tool.Title`.
- `browser` holds tools that run on the page, for example to change what the person sees. The agent hears what they answer, or the `message` they fail with. `inBrowser` and `Tells`, which says how far a tool is, come from `@shivaedev/chat/inBrowser.ts`.
- A page reads `guide.working`, `guide.isEmpty` and what each request used with `queries: () => ({ guide: Guide.atom })`. A component takes `reads: { guide: Guide }`. `Guide.clear()` is the command that begins a new conversation: `Button(h, "New conversation", { runs: Guide.clear() })`.

### The server's side

The address speaks AG-UI, which `effect/ai` serves:

```ts
const agent = AgUiServer.agent({ maxSteps: 8, system: "You help people with their trips.", toolkit: HelpTools });

export const help = httpRoute("POST", "/api/help", "signedIn", agentRoute(agent));
```

[`httpRoute`](https://github.com/ShivaeDev/platform/tree/main/packages/server#add-a-route-of-your-own) of `@shivaedev/identity` says who may ask, and `agentRoute` comes from `@shivaedev/http/server/agentRoute.ts`. A tool that names `SessionUser` in its `dependencies` can ask who that is. Give the route the tools with `.pipe(HttpRouter.provideRequest(HelpTools.toLayer({ … })))`. In an app without platform, `AgUiServer.layerHttp({ agent, path })` serves the agent, and everybody on the internet can use your model until you close that address yourself.

- **Everything in a question comes from the browser, and somebody can make it up:** what they said, what the agent said, what a tool answered, and `forwardedProps`, which you read with a Schema. Only `system` is yours. So each tool checks what the person who is signed in may see and do, never what the conversation says about them.
- **The person can read all that a tool answers**, also when no drawing shows it. What they may not know, a tool leaves out.
- A tool that may refuse has `failureMode: "return"`, and fails with a `message`. The person reads it, and the agent goes on. With Effect's default, a refusal ends the whole answer.
- **A tool that saves, sends or deletes only proposes it, and its drawing holds the button.** The agent may have read what a stranger wrote, and nobody is asked before a tool runs: `tool.proposeMeal(({ result }) => [result.name, Button(h, "Save it", { runs: send(api.meals.save, result) })])`.

## Show messages that your server keeps

```ts
import { Chat } from "@shivaedev/chat/Chat.ts";

Chat(
	h,
	"Dana",
	messages,
	{
		group: ({ day }) => day,
		key: conversation.id,
		mine: ({ authorId }) => authorId === me,
		runs: ({ id, text }) => send(api.messages.send, { conversationId: conversation.id, id, text }),
	},
	({ text, time }) => [text, h.time.children(time)],
);
```

The second argument is who the person writes to: the field says "Write to Dana". What somebody has typed and not sent is kept under `key`, so it has to differ from that of every other conversation in the app.

**Your server stores the message under the `id` that `runs` gets, and returns the first one when it comes twice,** which [`insertOrFind`](https://github.com/ShivaeDev/platform/tree/main/packages/sql#save-the-same-thing-twice-without-harm) does. What else `runs` puts in has to be the same on the next try. An id or a time that it makes up there makes the message another one, and it arrives twice.

- `onDone` is the message for afterwards. When it is a function of what the command answered, its parameter names the type: `onDone: ({ id }: Sent) => …`. `runs: false` is for somebody who may only read.
- `failure` is what went wrong and what to do about it: `failure: failure !== null && [failure, Button(h, "Try again", { runs: send(api.assistant.retry, { id }) })]`.
- `working` is what the other side does right now, in words: `"Reading your diary…"`. Nobody can send meanwhile, so it is not for "Dana is typing…".
- `earlier: messages.length === limit && Message.Earlier()` shows the button for older messages.
- `above` and `beside` stand in the field, for photos that go along and the button that adds one. `withoutText: true` lets somebody send them without words. What stands there is yours to keep. Once the message has arrived, take away only what went with it, because somebody may have added a photo meanwhile.

Draw what a model wrote with `markdown(h, text)` from `@shivaedev/chat/markdown.ts`. It loads no picture, because the address of one can carry what somebody said to a stranger's server.

`fillDraft(key, words)` is the command that puts words into the field, such as what a recording heard, and `{ sends: true }` sends the whole at once. `Composer(h, "What you still remember", { key, runs, onDone })` is the field alone, for a dialog.

## Set it up

```css
@import "@shivaedev/kit/kit.css";
@import "@shivaedev/chat/chat.css";
```

A `main` that holds a chat fills the screen. Anywhere else, put it in a box with a height. For phones, `index.html` needs `interactive-widget=resizes-content` in its `viewport`, or the keyboard covers the field.
