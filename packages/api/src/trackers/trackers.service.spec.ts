import { TrackersController } from "./trackers.controller";
import { MOVED_AT, stepFromText, visibleTrackers, withMoveTime, type TrackersService } from "./trackers.service";

const steps = (...names: string[]) => names.map((name) => ({ id: name.toLowerCase().replace(/[^a-z0-9]+/g, "_"), name }));
const events = steps("Interested", "Preparing", "Submitted", "Accepted", "Closed");
const jobs = steps("Pending", "Applied", "Interview", "Offer", "Rejected", "Closed");
const investors = steps("To do", "In progress", "Done");
const name = (list: typeof events, text: string) => stepFromText(list, text)?.name;

describe("stepFromText", () => {
  it("reads event statuses", () => {
    expect(name(events, "Interested")).toBe("Interested");
    expect(name(events, "preparing")).toBe("Preparing");
    expect(name(events, "Registered")).toBe("Submitted");
    expect(name(events, "Skipped")).toBe("Closed");
    expect(name(events, "BLOCKED / Do Not Apply")).toBe("Closed");
    expect(name(events, "draft ready, not sent")).toBe("Preparing");
    expect(name(events, "")).toBeUndefined();
  });

  it("reads job statuses", () => {
    expect(name(jobs, "Submitted")).toBe("Applied");
    expect(name(jobs, "application received")).toBe("Applied");
    expect(name(jobs, "Applied - Needs Interview")).toBe("Interview");
    expect(name(jobs, "Rejected")).toBe("Rejected");
    expect(name(jobs, "Expired")).toBe("Closed");
    expect(name(jobs, "Blocked")).toBe("Pending");
    expect(name(jobs, "Queued")).toBe("Pending");
    expect(name(jobs, "Applying")).toBe("Pending");
    expect(name(jobs, "To Do")).toBe("Pending");
    expect(name(jobs, "something else")).toBeUndefined();
  });

  it("reads investor statuses", () => {
    expect(name(investors, "contacted")).toBe("In progress");
    expect(name(investors, "In progress")).toBe("In progress");
    expect(name(investors, "done")).toBe("Done");
    expect(name(investors, "todo")).toBe("To do");
  });
});

describe("withMoveTime", () => {
  const now = new Date("2026-12-28T10:00:00Z");

  it("notes the time when a card changes step", () => {
    expect(withMoveTime({ a: "1", [MOVED_AT]: "old" }, { a: "2" }, true, now)).toEqual({ a: "2", [MOVED_AT]: now.toISOString() });
    expect(withMoveTime(null, null, true, now)).toEqual({ [MOVED_AT]: now.toISOString() });
  });

  it("keeps the last time when only a field changes, even if the page did not send it", () => {
    expect(withMoveTime({ a: "1", [MOVED_AT]: "old" }, { a: "2" }, false, now)).toEqual({ a: "2", [MOVED_AT]: "old" });
  });

  it("leaves a card that never moved as it is", () => {
    expect(withMoveTime({ a: "1" }, { a: "2" }, false, now)).toEqual({ a: "2" });
  });
});

describe("visibleTrackers", () => {
  const slugs = ["applications", "professors", "job-tracker", "events-tracker", "investor-tracker", "project-tracker", "visa-tracker"];
  const all = { definitions: slugs.map((slug) => ({ slug })), sections: slugs.map((tracker_slug) => ({ tracker_slug })) };

  it("gives an admin every tracker", () => {
    expect(visibleTrackers(all, true)).toEqual(all);
  });

  it("keeps the admin's own trackers from everyone else", () => {
    const seen = visibleTrackers(all, false);
    expect(seen.definitions.map((d) => d.slug)).toEqual(["applications", "professors", "visa-tracker"]);
    expect(seen.sections.map((s) => s.tracker_slug)).toEqual(["applications", "professors", "visa-tracker"]);
  });

  it("goes by the roles of the person asking", async () => {
    const controller = new TrackersController({ getDefinitions: async () => all } as unknown as TrackersService);
    for (const role of ["admin", "super_admin"]) expect(await controller.getDefinitions({ roles: [role] })).toEqual(all);
    for (const roles of [["student"], ["manager"], [], undefined]) expect((await controller.getDefinitions({ roles })).definitions).toHaveLength(3);
  });
});
