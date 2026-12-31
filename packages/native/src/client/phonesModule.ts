import { Phones } from "@shivaedev/push/generated/Phones.ts";
import { clientModule } from "@shivaedev/react/client/module.ts";
import { phonesPart } from "#client/phonesPart.ts";

export const phonesModule = clientModule({ phones: Phones }, ({ phones }, connection) => phonesPart(phones, connection));
