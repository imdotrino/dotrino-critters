// Roles: definen cómo se reparte el presupuesto de stats y de qué pools salen las
// habilidades. 'ranged' es a distancia (ignora el bloqueo posicional).
export const ROLES = ['tank', 'bruiser', 'dps', 'ranged', 'support', 'control'];

/** @type {Record<string, { es: string, en: string }>} */
export const ROLE_INFO = {
  tank:    { es: 'Tanque',     en: 'Tank' },
  bruiser:  { es: 'Peleador',   en: 'Bruiser' },
  dps:       { es: 'DPS',        en: 'DPS' },
  ranged: { es: 'Distancia',  en: 'Ranged' },
  support:   { es: 'Soporte',    en: 'Support' },
  control:   { es: 'Control',    en: 'Control' },
};

// Pesos de reparto del presupuesto entre HP/ATK/DEF/SPD (suman ~1).
/** @type {Record<string, import('../types.js').Stats>} */
export const ROLE_WEIGHTS = {
  tank:    { HP: 0.38, ATK: 0.24, DEF: 0.22, SPD: 0.16 },
  bruiser:  { HP: 0.30, ATK: 0.34, DEF: 0.16, SPD: 0.20 },
  dps:       { HP: 0.22, ATK: 0.40, DEF: 0.10, SPD: 0.28 },
  ranged: { HP: 0.28, ATK: 0.24, DEF: 0.18, SPD: 0.30 },
  support:   { HP: 0.34, ATK: 0.14, DEF: 0.28, SPD: 0.24 },
  control:   { HP: 0.30, ATK: 0.24, DEF: 0.22, SPD: 0.24 },
};

// Roles que atacan a distancia: ignoran la protección (pegan al fondo enemigo).
export const RANGED_ROLES = new Set(['ranged']);
