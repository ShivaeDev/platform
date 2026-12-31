import type { Html } from "effect/ui/html";

type Button<M> = ReturnType<Html.H<M>["button"]["attr"]>;

export function nothingMatches<M>(h: Html.H<M>, width: number, clear: (button: Button<M>) => Button<M>) {
	const everything = clear(h.button.class("table-press").attr("type", "button")).children("Show everything");
	return h.tbody.children(
		h.tr.key("nothing").children(h.td.attr("colspan", `${width}`).class("table-nothing").children("Nothing matches. ", everything)),
	);
}
