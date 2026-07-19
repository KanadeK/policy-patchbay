import { expect, test } from "@playwright/test";

test("shows the three fixture conflicts and their participating rules", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByText("3", { exact: true }).first()).toBeVisible();
  await expect(
    page.getByText("Conflict: deny-privileged ↔ allow-builder-privileged"),
  ).toBeVisible();
  await expect(page.getByLabel("Policy relationship graph")).toBeVisible();
});

test("disabling a rule recomputes the graph and findings", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: /Disable allow-builder-privileged/ })
    .click();
  await expect(page.getByText("2", { exact: true }).first()).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Enable allow-builder-privileged/ }),
  ).toBeVisible();
});

test("rejects malformed input and exports a real JSON report", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Policy manifest input").fill("{ definitely invalid");
  await page.getByRole("button", { name: "Import and analyze" }).click();
  await expect(page.getByRole("status")).toContainText("Import failed");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export JSON" }).click();
  expect((await download).suggestedFilename()).toBe(
    "policy-patchbay-report.json",
  );
});
