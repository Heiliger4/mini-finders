import "server-only";
import { JOB_FIELDS, listFamilies, type Family, type FieldId } from "@/lib/skill-maps/jobs";

export type JobIndex = { id: FieldId; name: string; color: string; families: Family[] }[];

/** The names of every job. Read once on the server, so a phone does not load every map to choose one. */
export const allJobs = async (): Promise<JobIndex> => Promise.all(JOB_FIELDS.map(async ({ id, name, color, load }) => ({ id, name, color, families: listFamilies(await load()) })));
