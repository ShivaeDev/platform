import { Context, Effect, Schema } from "effect";
import { Tool, Toolkit } from "effect/ai";
import type { AtomRegistry } from "effect/reactivity";
import { Command, UiSchema, type View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { expectTypeOf } from "vitest";
import { Button } from "@shivaedev/kit/Button.ts";
import { AgentChat } from "#AgentChat.ts";
import { agent } from "#agent.ts";
import { Chat } from "#Chat.ts";
import { Composer } from "#Composer.ts";
import { inBrowser, type Tells } from "#inBrowser.ts";

class Notes extends Context.Service<Notes, { readonly all: Effect.Effect<number> }>()("@shivaedev/chat/test/Notes") {}
class Post extends Command.Service<Post>()("Post", {
	args: { id: Schema.String, text: Schema.String },
	error: Schema.Struct({ message: Schema.String }),
	success: Schema.Null,
}) {}
class Pin extends Command.Service<Pin>()("Pin", { error: Schema.Struct({ message: Schema.String }), success: Schema.Int }) {}
const Server = Toolkit.make(Tool.make("search", { parameters: Schema.Struct({ about: Schema.String }), success: Schema.Array(Schema.String) }));
const Page = Toolkit.make(Tool.make("walk", { parameters: Schema.Struct({ steps: Schema.Int }), success: Schema.Int }));
const walk = Effect.fnUntraced(function* (_given: unknown, tells: Tells<{ readonly far: number }>) {
	yield* tells({ far: 1 });
	return yield* (yield* Notes).all;
});
const Ada = agent("Ada", "/api/ada", { browser: inBrowser(Page, { walk }), tools: Server });
const Message = UiSchema.TaggedEnum({ A: {}, B: { n: Schema.Int } });
interface Line {
	readonly id: string;
	readonly role: "assistant" | "user";
	readonly text: string;
}
declare const messages: readonly Line[];
declare const h: Html.H<typeof Message.Type>;
function mine({ role }: Line) {
	return role === "user";
}
function forgets() {
	h.p("No return");
}
const sends = Post.make;
const retries = Post.make({ id: "1", text: "Again" });
// @ts-expect-error The agent has no such tool.
AgentChat(h, Ada, {}, (tool) => [tool.fnd(() => "")]);
// @ts-expect-error While a tool runs it has no result.
AgentChat(h, Ada, {}, (tool) => [tool.search(() => "", { running: ({ result }) => result })]);
// @ts-expect-error Only a tool of the page can be stopped by itself.
AgentChat(h, Ada, {}, (tool) => [tool.search(() => "", { running: ({ progress }) => `${progress?.far}` })]);
// @ts-expect-error And only while it runs.
AgentChat(h, Ada, {}, (tool) => [tool.walk(({ stops }) => Button(h, "Stop", { runs: stops }))]);
// @ts-expect-error It tells what its handler says.
AgentChat(h, Ada, {}, (tool) => [tool.walk(() => "", { running: ({ progress }) => progress?.near })]);
// @ts-expect-error A drawing already has the `h` of the page.
AgentChat(h, Ada, {}, (tool) => [tool.search((own, { params }) => own.p(params.about))]);
// @ts-expect-error A drawing is returned.
AgentChat(h, Ada, {}, (tool) => [tool.search(forgets)]);
// @ts-expect-error The options have no such name.
AgentChat(h, Ada, { empyt: "Ask" });
// @ts-expect-error An agent is made with `agent`.
AgentChat(h, "/api/ada");
// @ts-expect-error Who reads of a failure is told what to do about it.
Chat(h, "Ada", messages, { failure: { words: "No" }, key: "1", mine, runs: sends }, ({ text }) => text);
// @ts-expect-error A command gets what somebody wrote.
Chat(h, "Ada", messages, { key: "1", mine, runs: () => Post }, ({ text }) => text);
// @ts-expect-error What somebody types is kept under a name.
Chat(h, "Ada", messages, { mine, runs: sends }, ({ text }) => text);
// @ts-expect-error A chat says which messages are the person's own.
Chat(h, "Ada", messages, { key: "1", runs: sends }, ({ text }) => text);
// @ts-expect-error A chat has a name.
Chat(h, messages, { key: "1", mine, runs: sends }, ({ text }) => text);
// @ts-expect-error It draws its messages.
Chat(h, "Ada", messages, { key: "1", mine, runs: sends });
// @ts-expect-error The options have no such name.
Chat(h, "Ada", messages, { key: "1", mine, runs: sends, wokring: "x" }, ({ text }) => text);
// @ts-expect-error The command for what somebody wrote is `runs`.
Chat(h, "Ada", messages, { key: "1", mine, onSend: sends }, ({ text }) => text);
// @ts-expect-error A message is not a drawing.
Chat(h, "Ada", messages, { key: "1", mine, runs: sends }, (message) => message);
// @ts-expect-error It sends each message.
Composer(h, "Ada", { key: "1", runs: Post });
// @ts-expect-error What somebody writes goes somewhere.
Composer(h, "Ada", { key: "1", onSubmit: sends });
// @ts-expect-error The page does not know this message.
Composer(h, "Ada", { key: "1", onDone: { _tag: "C" }, runs: sends });
// @ts-expect-error An agent has an address.
agent("Ada");
// @ts-expect-error A tool says what it tells.
inBrowser(Page, { walk: (_given, tells) => Effect.as(tells({ at: 1 }), 1) });
// @ts-expect-error A tool of the page says what it does.
inBrowser(Page, {});
// @ts-expect-error The page has no such tool.
inBrowser(Page, { rnu: () => Effect.succeed(1), walk: () => Effect.succeed(1) });
// @ts-expect-error It does it with an Effect.
inBrowser(Page, { walk: () => 1 });
// @ts-expect-error It answers with a number.
inBrowser(Page, { walk: () => Effect.succeed("far") });
// @ts-expect-error The page says what its tools do.
agent("Ada", "/api/ada", { browser: Page });
// @ts-expect-error A tool is of the server or of the page.
agent("Ada", "/api/ada", { browser: inBrowser(Page, { walk }), tools: Toolkit.make(Tool.make("walk")) });

type Needs<V> = View.Requirements<V>;
const quiet = AgentChat(h, Ada);
const drawn = AgentChat(h, Ada, {}, (tool) => [
	tool.search(({ params }) => Button(h, params.about, { runs: Pin.make({}) })),
	tool.walk(({ result }) => Button(h, `${result}`, { runs: retries }).on("focus", Message.A()), { running: ({ progress }) => `${progress?.far}` }),
]);
const held = Chat(h, "Ada", messages, { above: Button(h, "Pin", { runs: Pin.make({}) }), key: "1", mine, runs: sends }, () => quiet);

// What the agent, a tool of the page, a drawing and a command need, the page needs too, also where they need different things.
expectTypeOf<Needs<typeof quiet>>().toEqualTypeOf<AtomRegistry.AtomRegistry | Notes>();
expectTypeOf<Needs<typeof drawn>>().toEqualTypeOf<AtomRegistry.AtomRegistry | Notes | Pin | Post>();
expectTypeOf<Needs<typeof held>>().toEqualTypeOf<AtomRegistry.AtomRegistry | Notes | Pin | Post>();
// Two buttons stand beside the field, and each needs something of its own.
const two = Composer(h, "Ada", { beside: [Button(h, "Pin", { runs: Pin.make({}) }), quiet], key: "1", runs: sends });
expectTypeOf<Needs<typeof two>>().toEqualTypeOf<AtomRegistry.AtomRegistry | Notes | Pin | Post>();
const both = Chat(h, "Ada", messages, { key: "1", mine, runs: sends }, ({ role, text }) => [
	role === "user" ? text : quiet,
	Button(h, "Pin", { runs: Pin.make({}) }),
]);
expectTypeOf<Needs<typeof both>>().toEqualTypeOf<AtomRegistry.AtomRegistry | Notes | Pin | Post>();
const tools = AgentChat(h, Ada, {}, (tool) => [tool.search(() => [Button(h, "Again", { runs: retries }), Button(h, "Pin", { runs: Pin.make({}) })])]);
expectTypeOf<Needs<typeof tools>>().toEqualTypeOf<AtomRegistry.AtomRegistry | Notes | Pin | Post>();
