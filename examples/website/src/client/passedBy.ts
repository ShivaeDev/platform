// Every point that the pointer passed since its last event. Safari before 18.2 keeps none between two events.
export function passedBy(event: PointerEvent): readonly PointerEvent[] {
	const between = "getCoalescedEvents" in event ? event.getCoalescedEvents() : [];
	return between.length === 0 ? [event] : between;
}
