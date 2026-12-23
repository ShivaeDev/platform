import { useNavigate } from "@tanstack/react-router";
import type { Note } from "#test/notes/Store.ts";
import { useDeletion } from "#test/notes/useDeletion.ts";

// A note somebody else deleted first is gone from its page too, which the page's own query already says.
export function DeleteNote({ note: { id, title } }: { readonly note: Note }) {
	const navigate = useNavigate();
	function leave() {
		void navigate({ to: "/" });
	}
	const remove = useDeletion({ failures: { NotFound: "silent" }, onFailure: leave, onSuccess: leave });
	return (
		<button disabled={remove.pending} onClick={() => remove.dispatch({ id })} type="button">
			Delete {title}
		</button>
	);
}
