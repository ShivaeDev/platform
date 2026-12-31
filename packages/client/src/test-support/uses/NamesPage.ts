// Both, a form beside the list that it adds to: src/modules/shopping/client/AddNeed.tsx.

import { page } from "@shivaedev/client/ui/page.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import { api } from "#test/uses/api/api.ts";

const AddForm = form(api.shopping.add, (entry, { save }) => [entry.name("Name"), save("Save")]);

export const NamesPage = page("/names", {
	title: "Names",
	view: (h, { sending, title }) => h.main(h.h1(title), AddForm(h, {}), sending(api.shopping.add, { name: "Eggs" }) && h.p("Adding Eggs")),
	who: "signedIn",
});
