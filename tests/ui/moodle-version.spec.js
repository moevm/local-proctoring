import { test, expect } from '../fixtures/browser.js';
import { MANIFEST } from '../support/paths.js';

test('course page recommends updating a deprecated extension', async ({ session, api }) => {
  const version = MANIFEST.version;
  api.policy.latestVersion = null;
  api.policy.deprecatedVersions = [version];
  api.policy.blockOutdated = false;

  const page = await session.context.newPage();
  const courseUrl = 'https://e.moevm.pro/course/view.php?id=3';
  await page.route(courseUrl, (route) =>
    route.fulfill({
      contentType: 'text/html; charset=utf-8',
      body: '<p id="local-proctoring-version-check">Проверьте версию вручную.</p>',
    }),
  );
  await page.goto(courseUrl);

  const status = page.locator('#local-proctoring-version-check');
  await expect(status).toContainText(`Установленная версия Local Proctoring: ${version}.`);
  await expect(status).toContainText('Рекомендуем обновить расширение перед защитой.');
});
