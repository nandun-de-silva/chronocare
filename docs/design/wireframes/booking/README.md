# ChronoCare CC-76 - Booking Sequence Diagram

## Contents

| File | Description |
|---|---|
| `source/booking-sequence.mmd` | Editable Mermaid source |
| `booking-sequence.drawio` | Editable Draw.io diagram |
| `booking-sequence.png` | High-resolution PNG rendered directly from Mermaid |
| `booking-sequence.svg` | Scalable SVG rendered from Mermaid |
| `booking-sequence.drawio.png` | PNG exported from Draw.io |

## Repository locations

All exported diagram files are stored in:

`docs/design/wireframes/booking/`

The Mermaid source is stored in:

`docs/design/wireframes/booking/source/`

## Design rules

1. A booking request creates a Pending appointment with a 10-minute hold.
2. The appointment, active SlotAllocation and status history are saved transactionally. Notification records for the patient and doctor are also saved as part of the booking transaction.
3. `SlotAllocation.timeSlotId` has a UNIQUE constraint to prevent two patients from allocating the same time slot.
4. Confirmation conditionally changes Pending to Confirmed and sets `confirmedAt`.
5. If the hold expires first, the expiry job conditionally changes the still-Pending appointment to Cancelled and releases the active allocation.
6. Confirmation and expiry use conditional transactional state changes so only one transition succeeds. If an update affects zero rows, the losing operation must stop without making further changes to the allocation or status history.
7. After a successful commit, the Notification Service sends the appropriate new appointment notification to both the patient and doctor.
8. Notification delivery failure must not undo a successfully saved booking.

## Status consistency

The five project statuses are:

- Pending
- Confirmed
- Rescheduled
- Cancelled
- Completed

Expired temporary holds are represented as Cancelled with a system reason such as "Booking hold expired". No additional Expired status is introduced.

## Verification required

This diagram represents the intended design. It does not prove that the functionality is implemented.

Verify the database unique constraint, transactional state changes, expiry job, conditional update handling and post-commit notification handling against the code and tests.