import { expect, test, type Page } from "@playwright/test";

async function expectNonBlankCanvas(page: Page): Promise<void> {
  await expect(page.locator("canvas.game-canvas")).toBeVisible();
  await page.waitForFunction(() => {
    const canvas = document.querySelector("canvas.game-canvas") as HTMLCanvasElement | null;
    if (!canvas || canvas.width < 100 || canvas.height < 100) {
      return false;
    }

    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!gl) {
      return false;
    }

    const width = gl.drawingBufferWidth;
    const height = gl.drawingBufferHeight;
    const samplePoints = [
      [Math.floor(width * 0.5), Math.floor(height * 0.5)],
      [Math.floor(width * 0.35), Math.floor(height * 0.65)],
      [Math.floor(width * 0.7), Math.floor(height * 0.45)]
    ];

    return samplePoints.some(([x, y]) => {
      const pixel = new Uint8Array(4);
      gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      return pixel[3] > 0 && (pixel[0] > 0 || pixel[1] > 0 || pixel[2] > 0);
    });
  });
}

async function startRun(page: Page): Promise<void> {
  const jumpButton = page.getByTitle("Jump");

  if (await jumpButton.isVisible()) {
    await jumpButton.click();
  } else {
    await page.keyboard.press("Space");
  }

  await expect(page.locator(".status-pill")).toContainText(/running|gameOver/i);
  await expect.poll(async () => page.locator(".hud-stat").first().textContent()).toMatch(/[1-9]/);
}

test.describe("3D runner smoke", () => {
  test("renders a nonblank full-viewport canvas", async ({ page }, testInfo) => {
    await page.goto("/");
    const viewport = page.viewportSize();
    const box = await page.locator(".game-host").boundingBox();

    expect(box?.x).toBe(0);
    expect(box?.y).toBe(0);
    expect(box?.width).toBe(viewport?.width);
    expect(box?.height).toBe(viewport?.height);
    await expectNonBlankCanvas(page);
    await page.screenshot({ path: testInfo.outputPath("runner-framing.png"), fullPage: true });
  });

  test("plays, switches render preset, and persists config", async ({ page }, testInfo) => {
    await page.goto("/");
    await startRun(page);
    await expect(page.locator(".hud-stat").first()).toContainText(/\d{5}/);

    await page.getByLabel("Render").selectOption("wire-debug");
    await expectNonBlankCanvas(page);
    await page.reload();
    await expect(page.getByLabel("Render")).toHaveValue("wire-debug");
    await expectNonBlankCanvas(page);
    await page.screenshot({ path: testInfo.outputPath("runner-wire-preset.png"), fullPage: true });
  });
});
