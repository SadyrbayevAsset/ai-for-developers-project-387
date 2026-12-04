import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { AdminPage } from "../src/pages/admin";
import type { components } from "../src/generated/sdk";

type Booking = components["schemas"]["Booking"];
type MeetingType = components["schemas"]["MeetingType"];

const { get } = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock("@/lib/api", () => ({ api: { GET: get } }));

const meetingTypes: MeetingType[] = [
  {
    id: "type-1",
    name: "Консультация",
    description: "Разбор вопроса",
    durationMinutes: 30,
  },
];

function mockBookings(bookings: Booking[]) {
  get.mockImplementation(async (url: string) => {
    if (url === "/meeting-types") {
      return { data: meetingTypes, error: undefined };
    }
    if (url === "/bookings") {
      return { data: bookings, error: undefined };
    }
    return { data: undefined, error: { message: "not found" } };
  });
}

describe("AdminPage bookings", () => {
  beforeEach(() => {
    get.mockReset();
  });

  it("shows the topic next to the guest name when present", async () => {
    mockBookings([
      {
        id: "booking-1",
        meetingTypeId: "type-1",
        start: "2026-12-01T10:00:00.000Z",
        end: "2026-12-01T10:30:00.000Z",
        guestName: "Анна",
        guestEmail: "anna@example.com",
        topic: "Обсудить проект",
      },
    ]);

    render(<AdminPage />);

    await screen.findByText(/Анна/);
    expect(screen.getByTestId("booking-topic")).toHaveTextContent("Обсудить проект");
  });

  it("renders nothing extra for a booking without a topic", async () => {
    mockBookings([
      {
        id: "booking-2",
        meetingTypeId: "type-1",
        start: "2026-12-01T11:00:00.000Z",
        end: "2026-12-01T11:30:00.000Z",
        guestName: "Борис",
        guestEmail: "boris@example.com",
      },
    ]);

    render(<AdminPage />);

    await screen.findByText(/Борис/);
    expect(screen.queryByTestId("booking-topic")).not.toBeInTheDocument();
  });
});
