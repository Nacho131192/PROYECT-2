// Genera los iconos PNG de la aplicación a partir de public/iconos/icono.svg.
// Uso (solo hace falta al cambiar el icono): node tools/iconos.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
(async () => {
  const dir = path.join(__dirname, '..', 'public', 'iconos');
  const svg = fs.readFileSync(path.join(dir, 'icono.svg'), 'utf8');
  const b = await chromium.launch();
  for (const size of [180, 192, 512]) {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<html><body style="margin:0">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
    await p.screenshot({ path: path.join(dir, `icono-${size}.png`) });
    await p.close();
  }
  await b.close();
})();
