import { hydrateRoot } from "react-dom/client";
import { ShownPage } from "#test/ShownPage.tsx";

hydrateRoot(document.body, <ShownPage path={location.pathname} />);
