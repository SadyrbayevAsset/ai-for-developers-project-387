import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { BookingFormPage } from "../src/pages/booking-form";

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));

vi.mock("@/lib/api", () => ({ api: { GET: get, POST: post } }));

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router-dom")>();
  return {
    ...actual,
    useParams: () => ({ meetingTypeId: "type-1", slotStart: "test-slot" }),
    useNavigate: () => vi.fn(),
  };
});

const slotStart = "2026-12-01T10:00:00.000Z";

function renderForm() {
  render(
    <MemoryRouter>
      <BookingFormPage />
    </MemoryRouter>
  );
}

async function fillAndSubmit(topic?: string) {
  await screen.findByText("Консультация");

  fireEvent.change(screen.getByTestId("guest-name-input"), {
    target: { value: "Анна" },
  });
  fireEvent.change(screen.getByTestId("guest-email-input"), {
    target: { value: "anna@example.com" },
  });
  if (topic !== undefined) {
    fireEvent.change(screen.getByTestId("topic-input"), {
      target: { value: topic },
    });
  }

  const form = screen.getByTestId("confirm-booking-button").closest("form");
  fireEvent.submit(form!);

  await waitFor(() => expect(post).toHaveBeenCalled());
  return post.mock.calls[0][1].body as Record<string, unknown>;
}

describe("BookingFormPage topic", () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
    get.mockResolvedValue({
      data: [
        {
          id: "type-1",
          name: "Консультация",
          description: "Разбор вопроса",
          durationMinutes: 30,
        },
      ],
      error: undefined,
    });
    post.mockResolvedValue({
      data: {
        id: "booking-1",
        meetingTypeId: "type-1",
        start: slotStart,
        end: "2026-12-01T10:30:00.000Z",
        guestName: "Анна",
        guestEmail: "anna@example.com",
      },
      error: undefined,
    });
    renderForm();
  });

  it("trims the topic before sending it", async () => {
    const body = await fillAndSubmit("  Обсудить проект  ");

    expect(body.topic).toBe("Обсудить проект");
  });

  it("omits a whitespace-only topic from the request", async () => {
    const body = await fillAndSubmit("   ");

    expect(body).not.toHaveProperty("topic");
  });

  it("omits the topic when it is not filled in", async () => {
    const body = await fillAndSubmit();

    expect(body).not.toHaveProperty("topic");
  });

  it("shows a hint that filling the topic is recommended", async () => {
    await screen.findByText("Консультация");

    expect(screen.getByText(/Рекомендуем указать тему/)).toBeInTheDocument();
    expect(screen.getByText(/Максимум 200 символов/)).toBeInTheDocument();
  });

  it("limits the topic input to 200 characters", async () => {
    await screen.findByText("Консультация");
    const input = screen.getByTestId("topic-input");

    expect(input).toHaveAttribute("maxlength", "200");
    expect((input as HTMLInputElement).maxLength).toBe(200);
  });
});
