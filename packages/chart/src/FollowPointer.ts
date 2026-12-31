import { Schema, Stream } from "effect";
import { Mount, UiSchema } from "effect/ui";

const Spot = { across: Schema.Number, down: Schema.Number };
export const Pointer = UiSchema.TaggedEnum({
	LeftPointer: {},
	MovedPointer: Spot,
	ReleasedPointer: { ...Spot, still: Schema.Boolean },
});

export const FollowPointer = Mount.makeStream("FollowPointer", {}, (node: HTMLElement) => {
	let last: { readonly across: number; readonly down: number } | undefined;
	// Where a finger came down. It marks once it goes sideways or is lifted, because its first moves may scroll the page.
	let pressed: { readonly x: number; readonly y: number } | undefined;
	function spotOf({ clientX, clientY }: PointerEvent) {
		const box = node.getBoundingClientRect();
		return { across: (clientX - box.left) / box.width, down: (clientY - box.top) / box.height };
	}
	function pointer(type: "pointerdown" | "pointerleave" | "pointermove" | "pointerup") {
		return Stream.fromEventListener<PointerEvent>(node, type);
	}
	function marks({ clientX, clientY, pointerType, type }: PointerEvent) {
		if (pointerType !== "touch") {
			return true;
		}
		if (type === "pointerdown") {
			pressed = { x: clientX, y: clientY };
			return false;
		}
		if (pressed !== undefined && Math.abs(clientX - pressed.x) <= Math.abs(clientY - pressed.y)) {
			return false;
		}
		pressed = undefined;
		return true;
	}
	function arrives(event: PointerEvent) {
		const spot = spotOf(event);
		const still = last?.across === spot.across && last.down === spot.down;
		last = spot;
		return { ...spot, still };
	}
	// The tip lies over other rows. A tap on it is not a tap on them, and a drag that begins on it goes on.
	function onRows({ target }: PointerEvent) {
		return pressed === undefined || !(target instanceof Element && target.closest(".chart-tip") !== null);
	}
	const moved = Stream.merge(pointer("pointermove"), pointer("pointerdown")).pipe(
		Stream.filter(marks),
		Stream.map(arrives),
		Stream.filter(({ still }) => !still),
		Stream.map(({ across, down }) => Pointer.MovedPointer({ across, down })),
	);
	const released = pointer("pointerup").pipe(
		Stream.filter((event) => event.button === 0 && onRows(event)),
		Stream.map((event) => Pointer.ReleasedPointer(arrives(event))),
	);
	const left = pointer("pointerleave").pipe(Stream.filter(({ pointerType }) => pointerType !== "touch"));
	const elsewhere = Stream.fromEventListener<PointerEvent>(node.ownerDocument, "pointerup").pipe(
		Stream.filter(
			({ pointerType, target }) => pointerType === "touch" && target instanceof Node && node.closest(".chart")?.contains(target) !== true,
		),
	);
	const gone = Stream.merge(left, elsewhere).pipe(
		Stream.map(() => {
			last = undefined;
			return Pointer.LeftPointer();
		}),
	);
	return moved.pipe(Stream.merge(released), Stream.merge(gone));
});
