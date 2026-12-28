import { safeFetch } from "../common/safe-fetch";
import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from "@nestjs/common";
import { prisma } from "../prisma/prisma";

type Step = { id: string; name: string };
/** Steps the site itself relies on: where new entries start, and what counts as a success. */
const FIXED: Record<string, string[]> = { applications: ["interested", "accepted"], professors: ["to_contact"] };
/** The admin's own trackers. Nobody else is told they exist. */
const ADMIN_ONLY = ["job-tracker", "events-tracker", "investor-tracker", "project-tracker"];

/** What one person may see: an admin gets every tracker, anyone else all but the admin's own. */
export function visibleTrackers<D extends { slug: string }, S extends { tracker_slug: string }>(all: { definitions: D[]; sections: S[] }, admin: boolean) {
  if (admin) return all;
  return { definitions: all.definitions.filter((d) => !ADMIN_ONLY.includes(d.slug)), sections: all.sections.filter((s) => !ADMIN_ONLY.includes(s.tracker_slug)) };
}

/** Older trackers kept plain names. Everything leaves here as an id and a name, and each id once. */
export function readSteps(raw: unknown): Step[] {
  const steps = (Array.isArray(raw) ? raw : []).flatMap((x): Step[] => {
    const name = String((typeof x === "string" ? x : x?.name) ?? "").trim().slice(0, 40);
    const id = String((typeof x === "object" && x?.id) || name.toLowerCase().replace(/[^a-z0-9]+/g, "_")).slice(0, 60);
    return name && id ? [{ id, name }] : [];
  });
  const once = steps.filter((x, n) => steps.findIndex((y) => y.id === x.id) === n);
  if (!once.length) throw new BadRequestException("A tracker needs at least one step.");
  return once;
}


/**
 * Words people write in a card's Status, and the steps they mean, most telling first.
 * A rule is used only when the tracker has one of its steps, so "Blocked" is Pending
 * where there is a Pending step and Closed where there is not.
 */
const STATUS_WORDS: Array<[RegExp, string[]]> = [
  [/interview|video/, ["interview"]],
  [/reject|declin|unsuccessful/, ["rejected", "closed"]],
  [/closed|expired|skipped|deadline passed|withdrawn|cancel/, ["closed", "rejected", "done"]],
  [/offer/, ["offer", "accepted", "done"]],
  [/accepted|admitted|\bwon\b|selected/, ["accepted", "offer", "done"]],
  [/not (yet )?(sent|submitted|applied|registered)/, ["preparing", "pending", "to do", "interested"]],
  [/submitted|applied|application received|registered|\bsent\b/, ["submitted", "applied", "in progress"]],
  [/contacted|in progress|in-progress|ongoing|talking|follow/, ["in progress", "contacted", "preparing"]],
  [/preparing|drafting|draft|working on/, ["preparing", "in progress"]],
  [/blocked|do not apply/, ["pending", "closed"]],
  [/pending|queued|running|applying|to ?do|not started|waiting/, ["pending", "to do", "waiting", "interested"]],
  [/interested|watch|maybe|lead/, ["interested", "to do", "pending"]],
  [/done|complete|finished/, ["done", "completed", "closed"]],
];

const plain = (x: unknown) => String(x ?? "").toLowerCase().replace(/\s+/g, " ").trim();

/** The step a piece of status text names, or undefined when it names none. */
export function stepFromText(steps: Step[], text: unknown): Step | undefined {
  const t = plain(text);
  if (!t) return undefined;
  const exact = steps.find((x) => plain(x.name) === t || plain(x.id) === t || plain(x.id.replace(/_/g, " ")) === t);
  if (exact) return exact;
  for (const [words, names] of STATUS_WORDS) {
    if (!words.test(t)) continue;
    for (const name of names) {
      const hit = steps.find((x) => plain(x.name) === name);
      if (hit) return hit;
    }
  }
  return [...steps].sort((a, b) => b.name.length - a.name.length).find((x) => t.includes(plain(x.name)));
}

/** Where a card keeps the time it last changed step. It sits beside the fields, whose keys are section ids. */
export const MOVED_AT = "_moved_at";

/** The fields to save, with the time of the last move: a new one when the card moves, else the one it had. */
export function withMoveTime(before: unknown, fields: unknown, moved: boolean, now = new Date()): unknown {
  const at = moved ? now.toISOString() : ((before ?? {}) as Record<string, unknown>)[MOVED_AT];
  return at ? { ...((fields ?? {}) as Record<string, unknown>), [MOVED_AT]: at } : fields;
}

@Injectable()
export class TrackersService {
  async getDefinitions() {
    // Ensure default tracker definitions exist in DB so they can be customized
    const existingAppDef = await prisma.customTrackerDefinition.findUnique({ where: { slug: "applications" } });
    if (!existingAppDef) {
      await prisma.customTrackerDefinition.create({
        data: {
          slug: "applications",
          title: "Application Tracker",
          description: "Follow every scholarship from interest to outcome.",
          icon: "briefcase",
          pipeline_stages: [
            { id: "interested", name: "Interested" },
            { id: "preparing", name: "Preparing" },
            { id: "applied", name: "Applied" },
            { id: "interview", name: "Interview" },
            { id: "accepted", name: "Accepted" },
            { id: "rejected", name: "Rejected" },
          ],
        },
      });
    }

    const existingProfDef = await prisma.customTrackerDefinition.findUnique({ where: { slug: "professors" } });
    if (!existingProfDef) {
      await prisma.customTrackerDefinition.create({
        data: {
          slug: "professors",
          title: "Professor Tracker",
          description: "Labs, emails, and outreach status in one CRM.",
          icon: "graduation-cap",
          pipeline_stages: [
            { id: "to_contact", name: "To Contact" },
            { id: "contacted", name: "Contacted" },
            { id: "waiting", name: "Waiting" },
            { id: "collaborating", name: "Collaborating" },
          ],
        },
      });
    }

    const definitions = await prisma.customTrackerDefinition.findMany({
      orderBy: { created_at: "asc" },
    });

    const defaultAppSections = [
      { sub_section: "Basic & Funding", name: "Scholarship / College Program", description: "Target university, college, or fellowship title.", field_type: "Text", placeholder: "e.g. Stanford Knight-Hennessy Fellowship or Oxford Rhodes", required: true, is_group_by: false, order: 0 },
      { sub_section: "Basic & Funding", name: "Application Status", description: "Current stage in application pipeline.", field_type: "Select / Dropdown", options: ["Interested", "Preparing", "Applied", "Interview", "Accepted", "Rejected"], required: true, is_group_by: true, order: 1 },
      { sub_section: "Basic & Funding", name: "Priority Level", description: "Application importance level.", field_type: "Select / Dropdown", options: ["low", "medium", "high", "urgent"], required: true, is_group_by: false, order: 2 },
      { sub_section: "Basic & Funding", name: "Target Term / Intake", description: "Target academic term.", field_type: "Select / Dropdown", options: ["Fall 2026", "Spring 2027", "Fall 2027", "Winter 2027", "Summer 2026"], required: false, is_group_by: false, order: 3 },
      { sub_section: "Basic & Funding", name: "Grant / Award Amount ($)", description: "Scholarship funding or stipend amount.", field_type: "Number", placeholder: "e.g. 50000 or $50,000", required: false, is_group_by: false, order: 4 },
      { sub_section: "Basic & Funding", name: "Application Fee ($)", description: "Fee amount.", field_type: "Number", placeholder: "e.g. 75", required: false, is_group_by: false, order: 5 },
      { sub_section: "Basic & Funding", name: "Fee Waived?", description: "Check if application fee is waived.", field_type: "Checkbox", placeholder: "Fee Waived?", required: false, is_group_by: false, order: 6 },

      { sub_section: "Timeline & Dates", name: "Application Deadline", description: "Final submission deadline date.", field_type: "Date & Time", required: true, is_group_by: false, order: 7 },
      { sub_section: "Timeline & Dates", name: "Applied Date", description: "Submission date.", field_type: "Date & Time", required: false, is_group_by: false, order: 8 },
      { sub_section: "Timeline & Dates", name: "Interview Date", description: "Scheduled interview date.", field_type: "Date & Time", required: false, is_group_by: false, order: 9 },
      { sub_section: "Timeline & Dates", name: "Decision / Result Date", description: "Expected result announcement date.", field_type: "Date & Time", required: false, is_group_by: false, order: 10 },

      { sub_section: "Essay & Google Doc", name: "Essay Status", description: "Drafting progress.", field_type: "Select / Dropdown", options: ["not_started", "drafting", "under_review", "finalized"], required: false, is_group_by: false, order: 11 },
      { sub_section: "Essay & Google Doc", name: "Google Doc Essay Draft Link", description: "Link to shared writing document or draft.", field_type: "Link", placeholder: "https://docs.google.com/document/d/your-essay-id/edit", required: false, is_group_by: false, order: 12 },
      { sub_section: "Essay & Google Doc", name: "Essay Topic / Prompt & Target Word Count", description: "Motivation letter and essay drafting workspace with AI assistant.", field_type: "Essay with AI Assistant", placeholder: "e.g. Personal statement (650 words): Describe your academic journey...", required: false, is_group_by: false, order: 13 },

      { sub_section: "Checklist & Links", name: "Application Requirements Checklist", description: "Transcripts, recommendation letters, CV/Resume, test scores.", field_type: "Checklist", options: ["Official Transcript", "CV / Resume", "Test Scores (GRE/TOEFL/IELTS)", "Recommendation Letters"], required: false, is_group_by: false, order: 14 },
      { sub_section: "Checklist & Links", name: "Official Application Portal Link", description: "Online portal or scholarship website URL.", field_type: "Link", placeholder: "https://portal.university.edu", required: false, is_group_by: false, order: 15 },
    ];

    const defaultProfSections = [
      { sub_section: "Basic Profile", name: "Professor Name", description: "Full name and academic title.", field_type: "Text", placeholder: "e.g. Dr. Jane Doe", required: true, is_group_by: false, order: 0 },
      { sub_section: "Basic Profile", name: "University / Institution", description: "University or research institution.", field_type: "Text", placeholder: "e.g. MIT / Harvard", required: false, is_group_by: false, order: 1 },
      { sub_section: "Basic Profile", name: "Department / Field", description: "Academic department or faculty field.", field_type: "Text", placeholder: "e.g. Computer Science", required: false, is_group_by: false, order: 2 },
      { sub_section: "Basic Profile", name: "Outreach & Contact Status", description: "Contact stage (To Contact, Contacted, Waiting, Collaborating).", field_type: "Select / Dropdown", options: ["To Contact", "Contacted", "Waiting", "Collaborating"], required: true, is_group_by: true, order: 3 },
      { sub_section: "Basic Profile", name: "Email Address", description: "Official academic email address.", field_type: "Text", placeholder: "professor@university.edu", required: false, is_group_by: false, order: 4 },

      { sub_section: "Outreach & Research", name: "Research Area & Specialization", description: "Specific research topics, lab focus, and personal alignment notes.", field_type: "Text with Counter", placeholder: "Notes on research alignment, lab focus...", required: false, is_group_by: false, order: 5 },
      { sub_section: "Outreach & Research", name: "First Outreach Date", description: "Initial contact or email date.", field_type: "Date & Time", required: false, is_group_by: false, order: 6 },
      { sub_section: "Outreach & Research", name: "Follow-up Date", description: "Scheduled follow-up date.", field_type: "Date & Time", required: false, is_group_by: false, order: 7 },
      { sub_section: "Outreach & Research", name: "Email Draft / Outreach Notes", description: "Draft cold email or meeting notes with AI assistant.", field_type: "Essay with AI Assistant", placeholder: "Draft cold email or meeting notes...", required: false, is_group_by: false, order: 8 },

      { sub_section: "Links & References", name: "Faculty / Lab Web Page", description: "Lab website or faculty profile link.", field_type: "Link", placeholder: "https://lab.university.edu", required: false, is_group_by: false, order: 9 },
      { sub_section: "Links & References", name: "Publications & Materials", description: "Checklist of reviewed papers and sent materials.", field_type: "Checklist", options: ["Recent Papers Reviewed", "CV/Resume Sent", "Research Statement Sent", "Meeting Scheduled"], required: false, is_group_by: false, order: 10 },
    ];

    // Seed default configuration for applications if empty or missing group by
    const appSections = await prisma.customTrackerSection.findMany({ where: { tracker_slug: "applications" } });
    if (appSections.length === 0 || !appSections.some((s) => s.is_group_by)) {
      await prisma.customTrackerSection.deleteMany({ where: { tracker_slug: "applications" } });
      await prisma.customTrackerSection.createMany({
        data: defaultAppSections.map((sec) => ({ ...sec, tracker_slug: "applications" })),
      });
    }

    // Seed default configuration for professors if empty or missing group by
    const profSections = await prisma.customTrackerSection.findMany({ where: { tracker_slug: "professors" } });
    if (profSections.length === 0 || !profSections.some((s) => s.is_group_by)) {
      await prisma.customTrackerSection.deleteMany({ where: { tracker_slug: "professors" } });
      await prisma.customTrackerSection.createMany({
        data: defaultProfSections.map((sec) => ({ ...sec, tracker_slug: "professors" })),
      });
    }

    const sections = await prisma.customTrackerSection.findMany({
      orderBy: { order: "asc" },
    });

    return { definitions, sections };
  }

  /** A new tracker. Two trackers may share a name, and a name may be in any script, so the slug is made unique here. */
  async createDefinition(data: { title?: string; description?: string; pipeline_stages?: unknown }) {
    const title = String(data.title ?? "").trim().slice(0, 80);
    if (!title) throw new BadRequestException("Give the tracker a name.");
    const base = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "tracker";
    let slug = base;
    for (let n = 2; await prisma.customTrackerDefinition.findUnique({ where: { slug } }); n++) slug = `${base}-${n}`;
    return prisma.customTrackerDefinition.create({
      data: { slug, title, description: data.description?.trim() || null, icon: "layout-list", pipeline_stages: readSteps(data.pipeline_stages) },
    });
  }

  /** The name, the description and the steps. A step that holds entries leaves through removeStep, so none of them is lost. */
  async updateDefinition(slug: string, data: { title?: string; description?: string; pipeline_stages?: unknown }) {
    const old = await this.definition(slug);
    const steps = data.pipeline_stages === undefined ? undefined : readSteps(data.pipeline_stages);
    if (steps) {
      const gone = readSteps(old.pipeline_stages).filter((x) => !steps.some((y) => y.id === x.id));
      const use = await this.stepUse(slug);
      const stuck = gone.find((x) => use[x.id] || FIXED[slug]?.includes(x.id));
      if (stuck) throw new BadRequestException(`"${stuck.name}" is in use. Refresh the page and remove it there.`);
    }
    const title = data.title?.trim().slice(0, 80);
    return prisma.customTrackerDefinition.update({
      where: { slug },
      data: { ...(title && { title }), ...(data.description !== undefined && { description: data.description.trim() || null }), ...(steps && { pipeline_stages: steps }) },
    });
  }

  /** How many entries of all students stand on each step. */
  async stepUse(slug: string): Promise<Record<string, number>> {
    const rows =
      slug === "applications" ? (await prisma.applicationTracker.groupBy({ by: ["status"], _count: true })).map((r) => [r.status, r._count] as const)
      : slug === "professors" ? (await prisma.professorContact.groupBy({ by: ["status"], _count: true })).map((r) => [r.status, r._count] as const)
      : (await prisma.customTrackerData.groupBy({ by: ["stage_id"], where: { tracker_slug: slug }, _count: true })).map((r) => [r.stage_id, r._count] as const);
    return Object.fromEntries(rows.filter(([id]) => id));
  }

  /** Takes a step away and moves what stands on it to another one, together or not at all. */
  async removeStep(slug: string, id: string, to?: string) {
    const steps = readSteps((await this.definition(slug)).pipeline_stages);
    if (!steps.some((x) => x.id === id)) throw new NotFoundException("That step is already gone.");
    if (FIXED[slug]?.includes(id)) throw new BadRequestException("The site needs this step. You can rename it.");
    const left = steps.filter((x) => x.id !== id);
    if (!left.length) throw new BadRequestException("A tracker needs at least one step.");
    const used = (await this.stepUse(slug))[id] ?? 0;
    if (used && !left.some((x) => x.id === to)) throw new BadRequestException("Choose the step that takes over what is there.");
    const save = prisma.customTrackerDefinition.update({ where: { slug }, data: { pipeline_stages: left } });
    if (!to) return save;
    const move =
      slug === "applications" ? prisma.applicationTracker.updateMany({ where: { status: id }, data: { status: to } })
      : slug === "professors" ? prisma.professorContact.updateMany({ where: { status: id }, data: { status: to } })
      : prisma.customTrackerData.updateMany({ where: { tracker_slug: slug, stage_id: id }, data: { stage_id: to } });
    return (await prisma.$transaction([move, save]))[1];
  }

  private async definition(slug: string) {
    const found = await prisma.customTrackerDefinition.findUnique({ where: { slug } });
    if (!found) throw new NotFoundException("Tracker not found");
    return found;
  }

  async createSection(data: {
    tracker_slug: string;
    stage_id?: string;
    sub_section?: string;
    name: string;
    description?: string;
    field_type: string;
    options?: any;
    placeholder?: string;
    required?: boolean;
    is_group_by?: boolean;
    order?: number;
  }) {
    return prisma.customTrackerSection.create({
      data: {
        tracker_slug: data.tracker_slug,
        stage_id: data.stage_id || "general",
        sub_section: data.sub_section || "General",
        name: data.name,
        description: data.description,
        field_type: data.field_type,
        options: data.options || null,
        placeholder: data.placeholder || null,
        required: data.required ?? false,
        is_group_by: data.is_group_by ?? false,
        order: data.order ?? 0,
      },
    });
  }

  async updateSection(
    id: string,
    data: {
      sub_section?: string;
      name?: string;
      description?: string;
      field_type?: string;
      options?: any;
      placeholder?: string;
      required?: boolean;
      is_group_by?: boolean;
      order?: number;
    },
  ) {
    return prisma.customTrackerSection.update({
      where: { id },
      data: {
        ...(data.sub_section !== undefined && { sub_section: data.sub_section }),
        ...(data.name !== undefined && { name: data.name }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.field_type !== undefined && { field_type: data.field_type }),
        ...(data.options !== undefined && { options: data.options }),
        ...(data.placeholder !== undefined && { placeholder: data.placeholder }),
        ...(data.required !== undefined && { required: data.required }),
        ...(data.is_group_by !== undefined && { is_group_by: data.is_group_by }),
        ...(data.order !== undefined && { order: data.order }),
      },
    });
  }

  async reorderSections(items: Array<{ id: string; order: number }>) {
    return prisma.$transaction(
      items.map((item) =>
        prisma.customTrackerSection.update({
          where: { id: item.id },
          data: { order: item.order },
        }),
      ),
    );
  }

  async deleteSection(id: string) {
    return prisma.customTrackerSection.delete({
      where: { id },
    });
  }

  async deleteDefinition(slug: string) {
    if (FIXED[slug]) throw new BadRequestException("This tracker is part of the site.");
    await prisma.customTrackerSection.deleteMany({ where: { tracker_slug: slug } });
    await prisma.customTrackerData.deleteMany({ where: { tracker_slug: slug } });
    return prisma.customTrackerDefinition.delete({ where: { slug } });
  }

  /**
   * The steps a tracker's board shows, and the field that holds a card's status as text.
   * The board takes its columns from a group-by field's options when there is one, so this does too.
   */
  private async board(slug: string) {
    const def = await this.definition(slug);
    const sections = await prisma.customTrackerSection.findMany({ where: { tracker_slug: slug }, orderBy: { order: "asc" } });
    const group = sections.find((x) => x.is_group_by && Array.isArray(x.options) && x.options.length);
    // A tracker with no steps shows these three on its board.
    const shown = [{ id: "todo", name: "To Do" }, { id: "in_progress", name: "In Progress" }, { id: "completed", name: "Completed" }];
    let steps: Step[] = shown;
    try {
      steps = readSteps(group ? group.options : def.pipeline_stages);
    } catch {}
    const status = group ?? sections.find((x) => /^status$/i.test(x.name.trim())) ?? sections.find((x) => /status|stage/i.test(x.name) && !/essay/i.test(x.name));
    return { steps, status: status?.id };
  }

  /** The step a card belongs on: its own when the tracker has it, else what its Status says, else the first step. */
  private placeOf(steps: Step[], statusId: string | undefined, card: { stage_id?: string | null; title?: string; custom_fields_data?: unknown }) {
    if (card.stage_id && steps.some((x) => x.id === card.stage_id)) return card.stage_id;
    const fields = (card.custom_fields_data ?? {}) as Record<string, unknown>;
    const said = statusId ? fields[statusId] : undefined;
    const fromStatus = typeof said === "string" ? stepFromText(steps, said) : undefined;
    if (fromStatus) return fromStatus.id;
    // A title that says the thing is over, such as "(Closed 2026)" or "BLOCKED / Do Not Apply".
    const title = plain(card.title);
    if (/\bclosed\b|blocked|do not apply/.test(title)) {
      const over = steps.find((x) => ["closed", "rejected"].includes(plain(x.name)));
      if (over) return over.id;
    }
    return steps[0].id;
  }

  /** Puts every card of a tracker that stands on no step of it onto one, in place. Returns the counts before and after. */
  async repairSteps(slug: string, userId?: string) {
    const { steps, status } = await this.board(slug);
    const cards = await prisma.customTrackerData.findMany({ where: { tracker_slug: slug, ...(userId && { user_id: userId }) } });
    const count = (list: Array<{ stage_id: string | null }>) =>
      Object.fromEntries([...steps.map((x) => [x.name, list.filter((c) => c.stage_id === x.id).length] as const), ["(no step)", list.filter((c) => !steps.some((x) => x.id === c.stage_id)).length] as const]);
    const before = count(cards);
    const moves = cards.flatMap((c) => {
      const to = this.placeOf(steps, status, c);
      return to === c.stage_id ? [] : [{ id: c.id, to }];
    });
    for (let n = 0; n < moves.length; n += 100) {
      await prisma.$transaction(moves.slice(n, n + 100).map((m) => prisma.customTrackerData.update({ where: { id: m.id }, data: { stage_id: m.to } })));
    }
    const moved = new Map(moves.map((m) => [m.id, m.to]));
    const after = count(cards.map((c) => ({ stage_id: moved.get(c.id) ?? c.stage_id })));
    return { tracker: slug, total: cards.length, moved: moves.length, before, after };
  }

  async getUserEntries(trackerSlug: string, userId: string) {
    // Cards made before every card got a step are put on one the first time they are read.
    await this.repairSteps(trackerSlug, userId).catch(() => undefined);
    return prisma.customTrackerData.findMany({
      where: {
        user_id: userId,
        tracker_slug: trackerSlug,
      },
      orderBy: { created_at: "desc" },
    });
  }

  /** Writes a step's name into the card's Status field, so the two never disagree. */
  private withStatus(fields: unknown, statusId: string | undefined, step: Step | undefined) {
    const data = { ...((fields ?? {}) as Record<string, unknown>) };
    if (statusId && step) data[statusId] = step.name;
    return data;
  }

  async createUserEntry(
    trackerSlug: string,
    userId: string,
    data: {
      title: string;
      stage_id?: string;
      custom_fields_data?: any;
      links_json?: any;
      files_json?: any;
      essay_side_rules?: string;
    },
  ) {
    const title = String(data.title ?? "").trim();
    if (!title) throw new BadRequestException("Give the card a title.");
    const { steps, status } = await this.board(trackerSlug);
    // Every card starts on a step of its tracker: the one asked for, the one its Status names, or the first.
    const stage_id = this.placeOf(steps, status, { stage_id: data.stage_id, title, custom_fields_data: data.custom_fields_data });
    const step = steps.find((x) => x.id === stage_id);
    return prisma.customTrackerData.create({
      data: {
        user_id: userId,
        tracker_slug: trackerSlug,
        stage_id,
        title,
        custom_fields_data: this.withStatus(data.custom_fields_data, status, step) as any,
        links_json: data.links_json || [],
        files_json: data.files_json || [],
        essay_side_rules: data.essay_side_rules || "",
      },
    });
  }

  /** Moves several cards of one person to a step at once. */
  async moveUserEntries(trackerSlug: string, userId: string, ids: unknown, stageId: unknown) {
    const { steps, status } = await this.board(trackerSlug);
    const step = steps.find((x) => x.id === stageId);
    if (!step) throw new BadRequestException("Choose a step of this tracker.");
    const list = (Array.isArray(ids) ? ids : []).map(String).slice(0, 1000);
    const cards = await prisma.customTrackerData.findMany({ where: { id: { in: list }, user_id: userId, tracker_slug: trackerSlug } });
    await prisma.$transaction(
      cards.map((c) => prisma.customTrackerData.update({ where: { id: c.id }, data: { stage_id: step.id, custom_fields_data: withMoveTime(c.custom_fields_data, this.withStatus(c.custom_fields_data, status, step), c.stage_id !== step.id) as any } })),
    );
    return { moved: cards.length, stage_id: step.id };
  }

  async updateUserEntry(
    id: string,
    userId: string,
    data: {
      title?: string;
      stage_id?: string;
      status?: string;
      custom_fields_data?: any;
      links_json?: any;
      files_json?: any;
      essay_side_rules?: string;
    },
  ) {
    const existing = await prisma.customTrackerData.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException("Entry not found");
    if (existing.user_id !== userId) throw new ForbiddenException();

    // The step and the Status field say the same thing: a change to one is written to the other.
    const { steps, status } = await this.board(existing.tracker_slug);
    let stage_id = existing.stage_id;
    let fields = data.custom_fields_data !== undefined ? data.custom_fields_data : existing.custom_fields_data;
    if (data.stage_id !== undefined) {
      const step = steps.find((x) => x.id === data.stage_id);
      if (!step) throw new BadRequestException("Choose a step of this tracker.");
      stage_id = step.id;
      fields = this.withStatus(fields, status, step);
    } else if (status && data.custom_fields_data !== undefined) {
      const was = ((existing.custom_fields_data ?? {}) as Record<string, unknown>)[status];
      const now = ((fields ?? {}) as Record<string, unknown>)[status];
      const step = now !== was && typeof now === "string" ? stepFromText(steps, now) : undefined;
      if (step) stage_id = step.id;
    }
    if (!stage_id || !steps.some((x) => x.id === stage_id)) stage_id = this.placeOf(steps, status, { ...existing, custom_fields_data: fields });

    return prisma.customTrackerData.update({
      where: { id },
      data: {
        title: data.title !== undefined ? data.title : existing.title,
        stage_id,
        status: data.status !== undefined ? data.status : existing.status,
        custom_fields_data: (withMoveTime(existing.custom_fields_data, fields, stage_id !== existing.stage_id) as any) ?? undefined,
        links_json: data.links_json !== undefined ? data.links_json : existing.links_json,
        files_json: data.files_json !== undefined ? data.files_json : existing.files_json,
        essay_side_rules: data.essay_side_rules !== undefined ? data.essay_side_rules : existing.essay_side_rules,
      },
    });
  }

  async deleteUserEntry(id: string, userId: string) {
    const existing = await prisma.customTrackerData.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException("Entry not found");
    if (existing.user_id !== userId) throw new ForbiddenException();

    return prisma.customTrackerData.delete({ where: { id } });
  }

  async getLinkPreview(urlStr: string) {
    try {
      let targetUrl = urlStr.trim();
      if (!targetUrl.startsWith("http://") && !targetUrl.startsWith("https://")) {
        targetUrl = `https://${targetUrl}`;
      }
      const parsed = new URL(targetUrl);
      const host = parsed.hostname.replace(/^www\./, "");
      // safeFetch refuses internal addresses; a refused or failed fetch just means no preview text.
      const res = await safeFetch(targetUrl, {
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
        signal: AbortSignal.timeout(3000),
      }).catch(() => null);

      let title = host;
      let description = parsed.pathname !== "/" ? parsed.pathname : "";
      if (res && res.ok) {
        const html = await res.text();
        const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
        if (titleMatch && titleMatch[1]) {
          title = titleMatch[1].trim();
        }
        const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
        if (descMatch && descMatch[1]) {
          description = descMatch[1].trim();
        }
      }
      const favicon = `https://www.google.com/s2/favicons?domain=${host}&sz=64`;
      return {
        url: targetUrl,
        domain: host,
        title,
        description,
        favicon,
      };
    } catch {
      return {
        url: urlStr,
        domain: urlStr,
        title: urlStr,
        description: "",
        favicon: null,
      };
    }
  }
}
