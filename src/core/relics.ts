import { defaultMods, type BoardMods } from './board';
import type { GlyphName } from '../ui/art';
import type { Ingredient } from './types';

export type RelicId =
  | 'sal-de-piedra' | 'frasco-de-temple' | 'brasa-viva' | 'rocio-del-alba' | 'cuarzo-angular'
  | 'mortero-de-bronce' | 'bolsa-del-gremio' | 'destilacion-pura' | 'alambique-doble' | 'ouroboros'
  | 'vapor-diagonal' | 'balanza-de-plata' | 'ojo-de-saturno' | 'piedra-filosofal' | 'pacto-volatil';

export type Rarity = 'comun' | 'rara' | 'legendaria';
export type RelicType = 'Ayuda' | 'Puntuación' | 'Economía' | 'Regla' | 'Riesgo';

export interface RelicDef { id: RelicId; name: string; rarity: Rarity; type: RelicType; text: string; glyph: GlyphName; active?: boolean }

const def = (id: RelicId, name: string, rarity: Rarity, type: RelicType, glyph: GlyphName, text: string, active = false): RelicDef =>
  ({ id, name, rarity, type, glyph, text, active });

export const RELICS: Record<RelicId, RelicDef> = {
  'sal-de-piedra': def('sal-de-piedra', 'Sal de Piedra', 'comun', 'Ayuda', 'cristal', 'Al empezar cada tablero, se revela una casilla más.'),
  'frasco-de-temple': def('frasco-de-temple', 'Frasco de Temple', 'comun', 'Ayuda', 'frasco', 'El primer error de cada tablero no resta estabilidad.'),
  'brasa-viva': def('brasa-viva', 'Brasa Viva', 'comun', 'Puntuación', 'llama', 'Cada Fuego vale +5.'),
  'rocio-del-alba': def('rocio-del-alba', 'Rocío del Alba', 'comun', 'Puntuación', 'gota', 'Cada Agua vale +5.'),
  'cuarzo-angular': def('cuarzo-angular', 'Cuarzo Angular', 'comun', 'Puntuación', 'cuarzo', 'Las cuatro esquinas del tablero valen ×3.'),
  'mortero-de-bronce': def('mortero-de-bronce', 'Mortero de Bronce', 'comun', 'Puntuación', 'mortero', 'Cerrar una región suma +1 extra a la racha.'),
  'bolsa-del-gremio': def('bolsa-del-gremio', 'Bolsa del Gremio', 'comun', 'Economía', 'bolsa', '+2 de oro al terminar cada tablero.'),
  'destilacion-pura': def('destilacion-pura', 'Destilación Pura', 'comun', 'Puntuación', 'gota2', 'Terminar un tablero sin errores da +50% de esencia en él.'),
  'alambique-doble': def('alambique-doble', 'Alambique Doble', 'rara', 'Puntuación', 'alambique', 'Las dobles reacciones cuentan como triples.'),
  ouroboros: def('ouroboros', 'Ouroboros', 'rara', 'Puntuación', 'ouroboros', 'Una vez por tablero, una colocación sin cierre no rompe tu racha.'),
  'vapor-diagonal': def('vapor-diagonal', 'Vapor Diagonal', 'rara', 'Regla', 'diagonal', 'Las dos diagonales también puntúan al completarse.'),
  'balanza-de-plata': def('balanza-de-plata', 'Balanza de Plata', 'rara', 'Economía', 'balanza', 'Al terminar un tablero, 1 de oro por cada punto de estabilidad.'),
  'ojo-de-saturno': def('ojo-de-saturno', 'Ojo de Saturno', 'rara', 'Ayuda', 'ojo', 'Una vez por tablero, revela todas las posiciones de un ingrediente.', true),
  'piedra-filosofal': def('piedra-filosofal', 'Piedra Filosofal', 'legendaria', 'Regla', 'piedra', 'Una vez por tablero, una Quintaesencia: siempre correcta y sus cierres puntúan doble.', true),
  'pacto-volatil': def('pacto-volatil', 'Pacto Volátil', 'legendaria', 'Riesgo', 'reloj', 'Toda la esencia vale ×2, pero cada error resta 2 de estabilidad.'),
};

export interface BossMods { cursed: Ingredient | null }

/** Compone los efectos de los reactivos (y del jefe, si lo hay) sobre los ganchos del tablero. */
export function buildMods(owned: RelicId[], boss?: BossMods): BoardMods {
  const has = (id: RelicId) => owned.includes(id);
  const base = defaultMods();
  const cursed = boss?.cursed ?? null;
  return {
    includeDiagonals: has('vapor-diagonal'),
    pointsMultiplier: has('pacto-volatil') ? 2 : 1,
    cellValue(cell, ing, value, state) {
      if (cursed !== null && ing === cursed) return 0;
      let v = value;
      if (ing === 0 && has('brasa-viva')) v += 5;
      if (ing === 1 && has('rocio-del-alba')) v += 5;
      if (has('cuarzo-angular')) {
        const n = state.puzzle.layout.size;
        if (cell === 0 || cell === n - 1 || cell === n * (n - 1) || cell === n * n - 1) v *= 3;
      }
      return v;
    },
    groupPoints(group, sum, together) {
      const t = together === 2 && has('alambique-doble') ? 3 : together;
      return base.groupPoints(group, sum, t);
    },
    onStreak(next, kinds, ing) {
      if (cursed !== null && ing === cursed) return next - 1;
      return next + (has('mortero-de-bronce') && kinds.includes('region') ? 1 : 0);
    },
    onNoClose(state) {
      // Solo se gasta cuando de verdad salva una racha.
      if (has('ouroboros') && !state.flags.ouroboros && state.streak > 1) {
        state.flags.ouroboros = 1;
        return true;
      }
      return false;
    },
  };
}

export function relicBoardStart(owned: RelicId[]) {
  const c = (id: RelicId) => (owned.includes(id) ? 1 : 0);
  return { extraReveals: c('sal-de-piedra'), freeErrors: c('frasco-de-temple'), quintessence: c('piedra-filosofal'), saturnEye: c('ojo-de-saturno') };
}

export function relicBoardEnd(owned: RelicId[], ctx: { errors: number; stability: number; essence: number }) {
  let extraGold = 0;
  if (owned.includes('bolsa-del-gremio')) extraGold += 2;
  if (owned.includes('balanza-de-plata')) extraGold += ctx.stability;
  const essenceMultiplier = owned.includes('destilacion-pura') && ctx.errors === 0 ? 1.5 : 1;
  return { essenceMultiplier, extraGold };
}

export function errorCost(owned: RelicId[]): number {
  return owned.includes('pacto-volatil') ? 2 : 1;
}
