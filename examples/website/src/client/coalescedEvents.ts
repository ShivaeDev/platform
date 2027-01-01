// The browser sends one pointer event per frame, and this gives every point that the pointer passed in between. Safari before 18.2 knows only the last.
export function coalescedEvents(event: PointerEvent): readonly PointerEvent[] {
	const events = "getCoalescedEvents" in event ? event.getCoalescedEvents() : [];
	return events.length === 0 ? [event] : events;
}
