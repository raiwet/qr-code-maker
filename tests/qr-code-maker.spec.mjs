// The QR Code Maker's tests
import { test, expect, toolTests } from '../.site/tests/kit/common.mjs';

toolTests({ name: 'QR Code Maker' });

test('draws a code, and downloads it as an SVG', async ({ page }) => {
	await page.goto('./');
	await page.fill('#text', 'https://raiwet.ca');
	await expect(page.locator('#preview svg, #preview canvas, #preview img').first()).toBeVisible();
	const waiting = page.waitForEvent('download');
	await page.click('#download-svg');
	expect((await waiting).suggestedFilename()).toMatch(/\.svg$/);
});
