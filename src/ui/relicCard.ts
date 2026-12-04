import { RELICS, type RelicId } from '../core/relics';
import { priceOf } from '../core/run';
import { glyphSvg } from './art';
import { escapeText } from './dom';

export const RARITY_LABEL = { comun: 'Común', rara: 'Rara', legendaria: 'Legendaria' } as const;

export function relicCard(id: RelicId, opts: { price?: boolean; big?: boolean } = {}): string {
  const r = RELICS[id];
  const price = opts.price ? `<span class="precio">${glyphSvg('moneda', 2.2)}${priceOf(id)}</span>` : '';
  return `<article class="carta r-${r.rarity}${opts.big ? ' grande' : ''}" aria-label="${escapeText(r.name)}">
    <div class="carta-cab"><span class="rareza">${RARITY_LABEL[r.rarity]}</span>${price}</div>
    <div class="carta-arte">${glyphSvg(r.glyph, 1.6)}</div>
    <h3>${escapeText(r.name)}</h3>
    <p>${escapeText(r.text)}</p>
    <div class="carta-tipo">${r.type}${r.active ? ' · se activa' : ''}</div>
  </article>`;
}
