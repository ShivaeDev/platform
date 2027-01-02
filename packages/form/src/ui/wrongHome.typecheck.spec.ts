import { Layer, Schema } from "effect";
import { BrowserHost, Html } from "effect/ui/html";
import { Library, shelf } from "#test/alone/shelf.ts";
import { form } from "#ui/form.ts";
import { formLayer } from "#ui/formLayer.ts";

declare const library: Layer.Layer<Library>;
declare const root: HTMLElement;

const AddBook = form(
	{ name: "addBook", payload: Schema.Struct({ id: Schema.String }), run: (book) => Library.use(({ add }) => add({ ...book, title: "" })) },
	() => [],
);
const App = Html.component({ message: Schema.Never, model: Schema.Null, name: "App" }).make({
	init: () => null,
	update: ($) => $.model,
	view: (h) => h.main(AddBook(h, { id: "dune" })),
});

export const whole: Layer.Layer<never> = BrowserHost.mount(App, {}, root).pipe(Layer.provide([formLayer({ person: null }), library]));
export const signedIn: Layer.Layer<never> = BrowserHost.mount(shelf(library), {}, root);
// @ts-expect-error The page still asks for the Layer of the form.
export const formless: Layer.Layer<never> = BrowserHost.mount(App, {}, root).pipe(Layer.provide(library));
// @ts-expect-error The page still asks for what the command uses.
export const libraryless: Layer.Layer<never> = BrowserHost.mount(App, {}, root).pipe(Layer.provide(formLayer({ person: null })));
