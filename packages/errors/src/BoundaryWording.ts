import { Context } from "effect";

// An application words its outages once for every boundary a host builds for it, rather than passing options to each one.
export const BoundaryWording = Context.Reference<{ readonly message?: string; readonly unavailable?: string }>("@shivaedev/errors/BoundaryWording", {
	defaultValue: () => ({}),
});
