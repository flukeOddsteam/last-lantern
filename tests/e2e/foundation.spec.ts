import { expect, test } from "@playwright/test";

test("the approved showcase and the persistent auth service run side by side", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#status")).toHaveText(/\d+ \/ 4/);
  const result = await page.evaluate(async () => {
    const url = "http://localhost:27568/api/auth/";
    const guest = await fetch(`${url}guest`, { method: "POST" });
    const { accessToken, account } = await guest.json();
    const profile = await fetch(`${url}me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return {
      created: guest.status,
      guestId: account.id,
      activeId: (await profile.json()).account.id,
    };
  });
  expect(result.created).toBe(201);
  expect(result.activeId).toBe(result.guestId);
});
