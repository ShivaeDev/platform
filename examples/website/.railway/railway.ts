import { defineRailway } from "@shivaedev/deploy/adapters/railway/define.ts";
import { railwayProject } from "#railway";

// The command `railway config apply` reads this file and brings the services on Railway to what the project describes.
export default defineRailway(railwayProject);
