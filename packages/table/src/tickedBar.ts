import type { Html } from "effect/ui/html";
import type { ArrangedTable } from "#arrangeTable.ts";
import type { Content } from "#Look.ts";

type Button<M> = ReturnType<Html.H<M>["button"]["attr"]>;

export function tickedBar<M>(
	h: Html.H<M>,
	{ lines, shown, ticks }: ArrangedTable<M>,
	whatToDo: ((rows: readonly object[]) => Content<M>) | undefined,
	untick: (button: Button<M>) => Button<M>,
) {
	const ticked = lines.filter(({ key }) => ticks.has(key));
	if (whatToDo === undefined || ticked.length === 0) {
		return false;
	}
	const hidden = ticked.length - shown.filter(({ key }) => ticks.has(key)).length;
	return h.div
		.key("ticked")
		.class("table-ticked")
		.children(
			h.output.children(`${ticked.length} chosen${hidden > 0 ? `, ${hidden} not shown` : ""}`),
			whatToDo(ticked.map(({ row }) => row)),
			untick(h.button.class("table-press table-clear").attr("type", "button")).children("Choose none"),
		);
}
