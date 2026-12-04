# Review criteria

This file contains the criteria an independent reviewer uses when evaluating pull requests for the calendar booking service.

## Domain invariants

- The same time slot cannot be booked twice, even by different meeting types.
- Partial overlaps are forbidden; back-to-back bookings are allowed.
- Bookings are stored in-memory only; data does not survive a restart.
- The booking window is 14 calendar days starting from today.
- The calendar owner is single and pre-configured; there is no authentication.

## API and contract

- The API contract is defined in TypeSpec and is the single source of truth.
- `openapi/openapi.yaml` and `frontend/src/generated/sdk.ts` are generated artifacts; they must not be hand-edited.
- Any change to the contract must be followed by `npm run generate` so CI sees no diff.
- The backend must validate and normalize input; the frontend must not be the only validation layer.

## Booking behavior

- A guest can book a slot without registering.
- Creating a booking requires a valid meeting type, a free slot, guest name, and guest contact.
- A topic is optional, trimmed, limited to 200 characters, and omitted from responses when empty.
- The owner sees the topic next to the guest name in the bookings list only when a non-empty topic exists.

## What to check in every PR

1. **Correctness:** the change matches the linked specification and acceptance criteria.
2. **Tests:** the main, negative, and adjacent scenarios from the spec are covered.
3. **Generated artifacts:** `npm run generate` produces no diff.
4. **Lint and typecheck:** `npm run lint` and `npm run typecheck` pass.
5. **Risk:** the PR describes what could break and how to roll back.
6. **Commits:** messages follow Conventional Commits.

## How to leave a review comment

- Reference the file and line when possible.
- State the condition that triggers the defect.
- Describe the consequence of the defect.
- Suggest a fix or ask a clarifying question.
