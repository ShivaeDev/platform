import { Context } from "effect";

// The program behind a call. The id is the one in the person's list of connected programs, or in the list of their personal tokens, and stays the
// same from call to call.
export class CallingProgram extends Context.Service<CallingProgram, { readonly id: string; readonly name: string | null }>()(
	"@shivaedev/mcp/CallingProgram",
) {}
