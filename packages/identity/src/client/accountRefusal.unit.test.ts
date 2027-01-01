import { expect, it } from "vitest";
import { AuthFailure } from "#client/AuthFailure.ts";
import { accountRefusal } from "#client/accountRefusal.ts";

it("a page from before the app changed its ways to sign in says what helps, and a server that is down asks for another try", () => {
	function refused(status: number) {
		return accountRefusal({})(new AuthFailure({ cause: { status, statusText: "" }, code: "UNKNOWN" }));
	}
	expect(refused(404)).toMatchObject({ _tag: "NotFound", message: expect.stringContaining("Reload the page") });
	expect(refused(503)).toMatchObject({ _tag: "AuthUnavailable" });
});
