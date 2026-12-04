import { MAX_STABILITY, REPAIR_COST, SLOTS } from '../config/balance';
import { RELICS } from '../core/relics';
import { buyRelic, canAfford, leaveShop, priceOf, repair, reroll, sellRelic, sellValue, type RunState } from '../core/run';
import { glyphSvg } from './art';
import { escapeText, openSheet } from './dom';
import { miniHud } from './hud';
import { relicCard } from './relicCard';
import { sfx } from './sonido';

export function mountShopView(root: HTMLElement, run: RunState, onChange: () => void, onLeave: () => void): void {
  const shop = run.shop!;
  const nextIsBoss = run.boardIndex === 1;
  const offers = shop.offers.map((id, i) => {
    const sold = shop.sold[i];
    const canPay = canAfford(run, i);
    return `<div class="oferta${sold ? ' vendida' : ''}">${relicCard(id, { price: true })}
      <button type="button" class="boton${canPay ? '' : ' secundario'}" data-comprar="${i}" ${sold || !canPay ? 'disabled' : ''}>${sold ? 'Comprado' : canPay ? 'Comprar' : 'Falta oro'}</button></div>`;
  }).join('');
  const slots = Array.from({ length: SLOTS }, (_, k) => {
    const id = run.relics[k];
    if (!id) return '<span class="ranura vacia" aria-hidden="true"></span>';
    return `<button type="button" class="ranura${RELICS[id].rarity === 'legendaria' ? ' legendaria' : ''}" data-mio="${k}" aria-label="${escapeText(RELICS[id].name)}">${glyphSvg(RELICS[id].glyph)}</button>`;
  }).join('');
  root.innerHTML = `
  <section class="pantalla pantalla-tienda">
    <header class="hud"><div class="nivel"><small>Entre tableros</small><b>Tienda del gremio</b></div>${miniHud(run)}</header>
    <p class="tienda-intro">Elige reactivos para tu mesa. Tienes ${SLOTS} ranuras.</p>
    <div class="ofertas">${offers}</div>
    <div class="servicios">
      <button type="button" class="boton secundario" data-accion="renovar" ${run.gold < shop.rerollCost ? 'disabled' : ''}>Renovar ${glyphSvg('moneda', 2)}${shop.rerollCost}</button>
      <button type="button" class="boton secundario" data-accion="reparar" ${run.gold < REPAIR_COST || run.stability >= MAX_STABILITY ? 'disabled' : ''}>Reparar caldero ${glyphSvg('moneda', 2)}${REPAIR_COST}</button>
    </div>
    <div class="mis-ranuras"><h2>Tu mesa</h2><div class="ranuras">${slots}</div></div>
    <button type="button" class="boton seguir" data-accion="seguir">${nextIsBoss ? 'Enfrentarse al jefe' : 'Siguiente tablero'}</button>
  </section>`;

  root.querySelector('.ofertas')!.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-comprar]');
    if (!b || b.disabled) return;
    const i = Number(b.dataset.comprar);
    if (run.relics.length < SLOTS) {
      if (buyRelic(run, i)) { sfx.monedas(); onChange(); }
      return;
    }
    const id = shop.offers[i];
    const price = priceOf(id);
    const list = run.relics.map((r, k) => `<button type="button" class="opcion" data-k="${k}" ${run.gold + sellValue(r) < price ? 'disabled' : ''}>${glyphSvg(RELICS[r].glyph)}<span>${escapeText(RELICS[r].name)}</span><small>+${sellValue(r)} de oro</small></button>`).join('');
    const sheet = openSheet(`<h2>Mesa llena</h2><p>Para añadir ${escapeText(RELICS[id].name)}, vende uno de tus reactivos. Lo que obtengas se descuenta del precio.</p><div class="opciones">${list}</div><div class="acciones"><button type="button" class="boton secundario" data-cerrar>Cancelar</button></div>`, { label: 'Elegir reactivo que sustituir' });
    sheet.el.addEventListener('click', (ev) => {
      const t = ev.target as HTMLElement;
      if (t.closest('[data-cerrar]')) { sheet.close(); return; }
      const o = t.closest<HTMLButtonElement>('[data-k]');
      if (o?.disabled) return;
      if (o && buyRelic(run, i, Number(o.dataset.k))) { sfx.monedas(); sheet.close(); onChange(); }
    });
  });

  root.querySelector('.mis-ranuras')!.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-mio]');
    if (!b) return;
    const k = Number(b.dataset.mio);
    const id = run.relics[k];
    const sheet = openSheet(`${relicCard(id, { big: true })}<div class="acciones"><button type="button" class="boton secundario" data-cerrar>Cerrar</button><button type="button" class="boton" data-vender>Vender por ${sellValue(id)}</button></div>`, { label: RELICS[id].name });
    sheet.el.addEventListener('click', (ev) => {
      const t = ev.target as HTMLElement;
      if (t.closest('[data-cerrar]')) sheet.close();
      if (t.closest('[data-vender]')) { sellRelic(run, k); sfx.monedas(); sheet.close(); onChange(); }
    });
  });

  root.querySelector('[data-accion="renovar"]')!.addEventListener('click', () => { if (reroll(run)) onChange(); });
  root.querySelector('[data-accion="reparar"]')!.addEventListener('click', () => { if (repair(run)) { sfx.monedas(); onChange(); } });
  root.querySelector('[data-accion="seguir"]')!.addEventListener('click', () => { leaveShop(run); onLeave(); });
}
