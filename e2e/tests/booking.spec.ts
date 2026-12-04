import { test, expect, type Page } from "@playwright/test";

async function createMeetingType(page: Page, name: string) {
  await page.goto("/");
  await page.getByTestId("admin-link").click();
  await expect(page).toHaveURL(/\/admin/);

  await page.getByTestId("meeting-type-name-input").fill(name);
  await page.getByTestId("meeting-type-description-input").fill("15 минут");
  await page.getByTestId("meeting-type-duration-input").fill("15");
  await page.getByTestId("create-meeting-type-button").click();

  await expect(page.getByText(name)).toBeVisible();
}

async function bookSlot(
  page: Page,
  options: {
    typeName: string;
    slotIndex: number;
    guestName: string;
    guestEmail: string;
    topic?: string;
  }
) {
  await page.goto("/");
  await page.getByTestId("booking-cta").click();
  await expect(page).toHaveURL(/\/booking/);

  await page.getByText(options.typeName).click();
  await expect(page).toHaveURL(/\/booking\/.*\/slots/);

  await page.locator('[data-testid^="slot-"]').nth(options.slotIndex).click();
  await expect(page).toHaveURL(/\/booking\/.*\/slots\/.*/);

  await page.getByTestId("guest-name-input").fill(options.guestName);
  await page.getByTestId("guest-email-input").fill(options.guestEmail);
  if (options.topic !== undefined) {
    await page.getByTestId("topic-input").fill(options.topic);
  }
  await page.getByTestId("confirm-booking-button").click();

  await expect(page.getByText("Запись подтверждена")).toBeVisible();
}

function bookingCard(page: Page, guestName: string) {
  return page.locator('[data-testid^="booking-card-"]').filter({ hasText: guestName });
}

test("guest can book a slot and owner sees it without a topic", async ({ page }) => {
  await createMeetingType(page, "Консультация");
  await bookSlot(page, {
    typeName: "Консультация",
    slotIndex: 0,
    guestName: "Анна",
    guestEmail: "anna@example.com",
  });

  await page.goto("/admin");
  const card = bookingCard(page, "Анна");
  await expect(card).toBeVisible();
  await expect(card.getByTestId("booking-topic")).toHaveCount(0);
});

test("guest can enter a topic and owner sees it", async ({ page }) => {
  await createMeetingType(page, "Собеседование");
  await bookSlot(page, {
    typeName: "Собеседование",
    slotIndex: 1,
    guestName: "Вера",
    guestEmail: "vera@example.com",
    topic: "Обсудить проект",
  });

  await page.goto("/admin");
  await expect(bookingCard(page, "Вера").getByTestId("booking-topic")).toHaveText(
    "— Обсудить проект"
  );
});

test("whitespace-only topic renders nothing in the owner's list", async ({ page }) => {
  await createMeetingType(page, "Созвон");
  await bookSlot(page, {
    typeName: "Созвон",
    slotIndex: 2,
    guestName: "Глеб",
    guestEmail: "gleb@example.com",
    topic: "   ",
  });

  await page.goto("/admin");
  const card = bookingCard(page, "Глеб");
  await expect(card).toBeVisible();
  await expect(card.getByTestId("booking-topic")).toHaveCount(0);
});
