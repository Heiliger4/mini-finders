import { createHmac } from "node:crypto";
import { readCalBooking, validCalSignature } from "./cal-webhook";

const payload = { uid: "abc", title: "Call", startTime: "2027-01-05T09:00:00Z", endTime: "2027-01-05T09:20:00Z", attendees: [{ name: "Almaz", email: "Almaz@Example.com" }], metadata: { counsellor: "user-1", videoCallUrl: "https://app.cal.com/video/abc" } };

describe("Cal.com webhook", () => {
  it("accepts only a body signed with our secret", () => {
    const body = Buffer.from(JSON.stringify({ triggerEvent: "BOOKING_CREATED", payload }));
    const signature = createHmac("sha256", "secret").update(body).digest("hex");
    expect(validCalSignature("secret", signature, body)).toBe(true);
    expect(validCalSignature("other", signature, body)).toBe(false);
    expect(validCalSignature(null, "no-secret-provided", body)).toBe(false);
    expect(validCalSignature("secret", signature, Buffer.from("changed"))).toBe(false);
  });

  it("reads new, moved and cancelled bookings and ignores the rest", () => {
    expect(readCalBooking({ triggerEvent: "BOOKING_CREATED", payload })?.data).toMatchObject({ status: "confirmed", attendee_email: "almaz@example.com", meeting_url: "https://app.cal.com/video/abc" });
    expect(readCalBooking({ triggerEvent: "BOOKING_CREATED", payload })?.counsellor).toBe("user-1");
    expect(readCalBooking({ triggerEvent: "BOOKING_RESCHEDULED", payload: { ...payload, uid: "new", rescheduleUid: "abc" } })?.replaces).toBe("abc");
    expect(readCalBooking({ triggerEvent: "BOOKING_CANCELLED", payload })?.data.status).toBe("cancelled");
    expect(readCalBooking({ triggerEvent: "PING", payload: {} })).toBeNull();
    expect(readCalBooking({ triggerEvent: "BOOKING_CREATED", payload: { ...payload, startTime: "soon" } })).toBeNull();
  });
});
