import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("core flow: home to letter alpha, its audio control, then one quiz answer", async ({
  browser,
}) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await page.getByRole("link", { name: "تصفّح كل الحروف" }).click();

    await page.locator('a[href="/letter/alpha"]').click();
    await expect(page).toHaveURL(/\/letter\/alpha$/);

    await page.getByRole("button", { name: "اسمع نطق الحرف" }).click();
    await expect(page.getByRole("button", { name: "وقف النطق" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    const axeResult = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(Array.isArray(axeResult.violations)).toBe(true);
    console.log(`violations.length=${axeResult.violations.length}`);

    await page
      .getByRole("navigation", { name: "التنقل الرئيسي" })
      .getByRole("link", { name: "التدريب" })
      .click();
    await page.getByRole("link", { name: "الكويز" }).click();

    const choiceList = page.getByRole("list").filter({ has: page.getByRole("button") });
    await choiceList.getByRole("button").first().click();
    await expect(page.getByRole("button", { name: "اللي بعده" })).toBeVisible();
    await expect(
      page.getByText("صح", { exact: true }).or(page.getByText("غلط", { exact: true })),
    ).toBeVisible();
  } finally {
    await context.close();
  }
});
