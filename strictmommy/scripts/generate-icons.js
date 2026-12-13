const { chromium } = require('playwright');
const out = process.argv[2];
const HEART = "M50 84C24 67 10 52 10 35C10 22 20 13 32 13C40 13 46 17 50 24C54 17 60 13 68 13C80 13 90 22 90 35C90 52 76 67 50 84Z";
const svg = (fill, size) => `<svg width="${size}" height="${size}" viewBox="0 0 100 100"><path d="${HEART}" fill="${fill}"/></svg>`;
const page = (bg, inner, w, h) => `<html><body style="margin:0;width:${w}px;height:${h}px;background:${bg};display:flex;align-items:center;justify-content:center">${inner}</body></html>`;
(async () => {
  const b = await chromium.launch();
  const shots = [
    ['icon.png', 1024, 1024, page('#E8A598', svg('#FFF8F1', 600), 1024, 1024)],
    ['adaptive-icon.png', 1024, 1024, page('transparent', svg('#FFF8F1', 470), 1024, 1024)],
    ['splash-icon.png', 512, 512, page('transparent', svg('#E39A8B', 300), 512, 512)],
    ['favicon.png', 96, 96, page('#E8A598', svg('#FFF8F1', 64), 96, 96)],
  ];
  for (const [name, w, h, html] of shots) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.setContent(html);
    await p.screenshot({ path: `${out}/${name}`, omitBackground: html.includes('transparent') });
    await p.close();
  }
  await b.close();
})();
