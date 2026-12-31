import { connect } from "@shivaedev/client/ui/connect.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Dialog } from "@shivaedev/kit/Dialog.ts";
import { adminContracts } from "#adminContracts.ts";

const { api } = connect(adminContracts);
const ends = send(api.adminSessions.revoke, { id: "1" });

export const forPeople = page("/", { title: "Sessions", view: (h) => h.main(Button(h, "End it", { runs: ends })), who: "signedIn" });

export const pressed = page("/", {
	title: "Sessions",
	view: (h) => h.main(Button(h, "End it", { runs: ends })),
	// @ts-expect-error a visitor would press it for nothing
	who: "anybody",
});

export const opened = page("/", {
	title: "Sessions",
	view: (h) => h.main(Dialog(h, "End it?", { button: Button(h, "End it") }, () => [Button(h, "Yes", { runs: ends })])),
	// @ts-expect-error a visitor would press what stands in the dialog for nothing
	who: "anybody",
});
