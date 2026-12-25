import { useRouter } from "@tanstack/react-router";
import { MenuIcon, XIcon } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { Button } from "#client/ui/button.tsx";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "#client/ui/dialog.tsx";

export function PhoneMenu({ children }: { readonly children: ReactNode }) {
	const router = useRouter();
	const [open, setOpen] = useState(false);
	useEffect(() => router.subscribe("onBeforeLoad", () => setOpen(false)), [router]);
	return (
		<Dialog onOpenChange={setOpen} open={open}>
			<DialogTrigger render={<Button variant="outline" />}>
				<MenuIcon aria-hidden /> Menu
			</DialogTrigger>
			<DialogContent
				className="inset-y-0 left-0 max-w-72 translate-0 content-start overflow-y-auto rounded-none pt-[calc(1rem+var(--safe-top))] pb-[calc(1rem+var(--safe-bottom))] pl-[calc(1rem+var(--safe-left))]"
				showCloseButton={false}
			>
				<div className="flex items-center justify-between pl-3">
					<DialogTitle className="text-base">Menu</DialogTitle>
					<DialogClose aria-label="Close" render={<Button variant="ghost" />}>
						<XIcon aria-hidden />
					</DialogClose>
				</div>
				{children}
			</DialogContent>
		</Dialog>
	);
}
