import type { FailureView } from "@shivaedev/client/ui/failureView.ts";
import type { LoadingView } from "@shivaedev/client/ui/look.ts";
import { NotesRoute } from "#test/notes/ui/Route.ts";

export const failureScreen: FailureView = (h, { heading, message }) =>
	h.main(
		h.h1(`${heading ?? "The app"} is having a bad day`),
		h.p.attr("role", "alert").children(message),
		h.a.attr("href", NotesRoute.List.href()).children("Start again"),
	);

export const listFailure: FailureView = (h, { message, retry }) =>
	h.p
		.attr("role", "alert")
		.children(`Sorry! ${message} `, retry !== undefined && h.button.attr("type", "button").on("click", retry).children("Try again"));

export const listLoading: LoadingView = (h) => h.p.attr("role", "status").children("Fetching your notes…");
