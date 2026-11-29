# Dashboard section: Applications

**Regular users only** (not manager-only tab set, not admin).

## Header

“Application Tracker” + **Add Manually** toggle.

## Manual form

Required: `scholarship_title`  
Optional: deadline, application_link, portal_link, amount, priority (low/medium/high/urgent), notes  
Submit → `POST /api/tracker`

## List (each row editable)

- Title
- Status select: interested, preparing, applied, interview, accepted, rejected (colored)
- Essay status, documents status, recommendation letters
- Priority
- DeadlineBadge
- External icons for application_link and portal_link
- Delete

`PATCH /api/tracker/:id` on change. `DELETE` with trash.

## Empty

Icon + “No applications tracked yet”.
