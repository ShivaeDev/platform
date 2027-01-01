import { View } from "effect/ui";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";

type Piece<M, R> = View.Content<M, R> | false | null | string;
type List<Each> = readonly (Each | undefined)[];

// What stands in a message: a drawing, words, or a list of both, such as the photos of a message before its text. A condition may leave something out. `undefined` is only for a list, so a
// function that forgets its `return` does not compile.
export type Drawn<M, R = never> = Piece<M, R> | List<Piece<M, R> | List<Piece<M, R>>>;

// What an app draws. What it needs from the page is in the type of the function that takes it.
export function drawn<M>(content: unknown): View.Children<M> {
	return View.children<M>([trusted<Drawn<M> | undefined>(content)].flat());
}
