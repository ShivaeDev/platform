# @shivaedev/chat

Conversations for an app on Effect UI: with an agent whose answers stream in, or with somebody whose messages your server keeps. It needs only Effect and `@shivaedev/kit`.

```ts
import { AgentChat } from "@shivaedev/chat/AgentChat.ts";
import { agent } from "@shivaedev/chat/agent.ts";
```

Each function has a file of its own name.

## Talk to an agent

```ts
const Help = agent("Help", "/api/help");

// in a view
h.main(h.h1("Help"), AgentChat(h, Help));
```

The name is what people read: "Help is writing…". The answer appears as it is written. The person can stop it, try again after a failure, and leave the page while it goes on. It lives as long as the app is open, or until they sign out.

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

- `tools` is the server's `Toolkit`, for its types. A drawing gets `{ params, result }` once the tool has answered, and `running` gets `{ params }` before. A call without a drawing, and one that failed or was stopped, is one line with the tool's `Tool.Title`, and opens to what it was asked and what came of it.
- `browser: inBrowser(toolkit, handlers)` holds tools that run on the page. The agent hears what they answer, or the `message` they fail with, and goes on. They may `yield*` services, which the page then needs. `Tells<…>`, from the same file, types how far they are, and `running` gets the last of it as `progress`. The person can stop each one.
- `forwardedProps` goes along with each question, and the server reads it under that name.
- `queries: () => ({ guide: Guide.atom })` gives a page `guide` with `{ failure, isEmpty, usage, working }`, and `reads: { guide: Guide }` gives the same to a component. `usage` has one entry for each request. `Guide.clear()` is the command that begins a new conversation: `Button(h, "New conversation", { disabled: guide.working || guide.isEmpty, runs: Guide.clear() })`.

### The server's side

The address speaks AG-UI, which `effect/ai` serves:

```ts
const agent = AgUiServer.agent({ maxSteps: 8, system: "You help people with their trips.", toolkit: HelpTools });

export const help = httpRoute("POST", "/api/help", "signedIn", agentRoute(agent));
```

[`httpRoute`](https://github.com/ShivaeDev/platform/tree/main/packages/server#add-a-route-of-your-own) of `@shivaedev/identity` says who may ask, and `agentRoute` of `@shivaedev/http` answers with the agent. A tool that names `SessionUser` in its `dependencies` can ask who that is. The model and the tools are services: those of your modules are there, and the tools come with `.pipe(HttpRouter.provideRequest(HelpTools.toLayer({ … })))`, in the file of the agent. Without platform, `AgUiServer.layerHttp({ agent, path })` serves the agent. Close that address yourself, or everybody on the internet can use your model.

- **Everything in a question comes from the browser, and somebody can make it up:** what they said, what the agent said, what a tool answered, and `forwardedProps`, which you read with a Schema. Only `system` is yours. So each tool checks what the person who is signed in may see and do, never what the conversation says about them.
- **The person can read all that a tool answers**, also when no drawing shows it. What they may not know, a tool leaves out.
- A tool that may refuse has `failureMode: "return"`, and fails with a `message`. The person reads it, and the agent goes on. With Effect's default, a refusal ends the whole answer.
- **A tool that saves, sends or deletes only proposes it, and its drawing holds the button.** The agent may have read what a stranger wrote, and nobody is asked before a tool runs: `tool.proposeMeal(({ result }) => [result.name, Button(h, "Save it", { runs: send(api.meals.save, result) })])`.

## Show messages that your server keeps

```ts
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

The words are who the person writes to: the field says "Write to Dana", and a screen reader hears "Dana:" before what Dana wrote.

- `key` tells this conversation from every other one of the app. What somebody has typed and not sent is kept under it. `fillDraft(key, words)` is the command that adds words and puts the person there, and `{ sends: true }` sends the whole at once.
- `runs` gets `{ id, text }`. **Your server stores the message under that id and returns the first one when it comes twice.** What else `runs` puts in has to be the same on the next try: an id or a time that it makes up there makes the message another one, and it arrives twice. The words leave the field once the message is among `messages`, or the command has succeeded. `onDone` is the message for afterwards. It may be a function of what the command answered, whose parameter names its type: `onDone: ({ id }: Sent) => …`. `runs: false` is for somebody who may only read.
- `failure` is what went wrong and what to do about it: `failure: failure !== null && [failure, Button(h, "Try again", { runs: send(api.assistant.retry, { id }) })]`. `working` is what the other side does right now, in words: `"Reading your diary…"`. Nobody can send meanwhile, so it is not for "Dana is typing…".
- `suggests` are messages to send with a press. They are there while nothing is typed; with an agent, only before the first question.
- `group` puts words above the messages where they change. `earlier: messages.length === limit && Message.Earlier()` shows the button for older ones. `empty` is there before the first.
- `above` and `beside` stand in the field: the photos that go along, and buttons that add one. `IconButton` with `HtmlFiles.pick` takes little room there. `withoutText: true` lets somebody send them without words. What stands there is yours to keep, and once the message has arrived, take away only what went with it, because somebody may have added a photo meanwhile.

A message is a bubble. What a model wrote takes the whole width: draw it with `markdown(h, text)`, which loads no picture, runs nothing, and says to which site a link leads.

`Composer(h, "What you still remember", { key, runs, onDone, … })` is the field alone, for a dialog: `onDone: close`.

## Set it up

```sh
pnpm add @shivaedev/chat @shivaedev/kit effect
```

```css
@import "@shivaedev/kit/kit.css";
@import "@shivaedev/chat/chat.css";
```

A `main` that holds a chat fills the screen. Anywhere else, put it in a box with a height. For phones, `index.html` needs `interactive-widget=resizes-content` in its `viewport`, or the keyboard covers the field.
