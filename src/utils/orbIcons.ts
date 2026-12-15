import { SKILL_AND_PASSIVE_ICONS_BY_EN } from './generatedIcons';

/**
 * Curated Path of Exile 2 currency, orb, rune, essence, emotion, and crafting item icons.
 */
export const CURRENCY_AND_ITEM_ICONS_BY_EN: Record<string, string> = {
  // Orbs (Section 14 & Section 26)
  'Orb of Transmutation': '/assets/orbs/orb-of-transmutation.webp',
  'Orb of Augmentation': '/assets/orbs/orb-of-augmentation.webp',
  'Orb of Alchemy': '/assets/orbs/orb-of-alchemy.webp',
  'Regal Orb': '/assets/orbs/regal-orb.webp',
  'Chaos Orb': '/assets/orbs/chaos-orb.webp',
  'Exalted Orb': '/assets/orbs/exalted-orb.webp',
  'Divine Orb': '/assets/orbs/divine-orb.webp',
  'Orb of Annulment': '/assets/orbs/orb-of-annulment.webp',
  'Orb of Chance': '/assets/orbs/orb-of-chance.webp',
  'Vaal Orb': '/assets/orbs/vaal-orb.webp',
  "Artificer's Orb": '/assets/orbs/artificers-orb.webp',
  "Lesser Jeweller's Orb": '/assets/orbs/lesser-jewellers-orb.webp',
  "Greater Jeweller's Orb": '/assets/orbs/greater-jewellers-orb.webp',
  "Perfect Jeweller's Orb": '/assets/orbs/perfect-jewellers-orb.webp',
  'Fracturing Orb': '/assets/orbs/fracturing-orb.webp',
  'Vaal Cultivation Orb': '/assets/orbs/vaal-cultivation-orb.webp',

  // Scrolls, Mirrors & Quality Currency (Section 14)
  'Scroll of Wisdom': '/assets/items/scroll-of-wisdom.webp',
  'Mirror of Kalandra': '/assets/items/mirror-of-kalandra.webp',
  "Blacksmith's Whetstone": '/assets/items/blacksmiths-whetstone.webp',
  "Armourer's Scrap": '/assets/items/armourers-scrap.webp',
  "Arcanist's Etcher": '/assets/items/arcanists-etcher.webp',
  "Glassblower's Bauble": '/assets/items/glassblowers-bauble.webp',
  "Gemcutter's Prism": '/assets/items/gemcutters-prism.webp',

  // Runes, Soul Cores, Essences, Omens & Catalysts (Section 14)
  Rune: '/assets/items/rune.webp',
  'Soul Core': '/assets/items/soul-core.webp',
  Essence: '/assets/items/essence.webp',
  'Greater Essence': '/assets/items/greater-essence.webp',
  Omen: '/assets/items/omen.webp',
  Catalyst: '/assets/items/catalyst.webp',

  // Distilled Emotions (Section 14)
  'Distilled Emotion': '/assets/items/distilled-emotion.webp',
  'Distilled Ire': '/assets/items/distilled-ire.webp',
  'Distilled Guilt': '/assets/items/distilled-guilt.webp',
  'Distilled Greed': '/assets/items/distilled-greed.webp',
  'Distilled Paranoia': '/assets/items/distilled-paranoia.webp',
  'Distilled Envy': '/assets/items/distilled-envy.webp',
  'Distilled Disgust': '/assets/items/distilled-disgust.webp',
  'Distilled Despair': '/assets/items/distilled-despair.webp',
  'Distilled Fear': '/assets/items/distilled-fear.webp',
  'Distilled Suffering': '/assets/items/distilled-suffering.webp',
  'Distilled Isolation': '/assets/items/distilled-isolation.webp',

  // Crafting Benches, Trials & Pinnacle Keys / Fragments (Section 14)
  'Salvage Bench': '/assets/items/salvage-bench.webp',
  'Currency Exchange': '/assets/items/currency-exchange.webp',
  'Djinn Barya': '/assets/items/djinn-barya.webp',
  'Inscribed Ultimatum': '/assets/items/inscribed-ultimatum.webp',
  Breachstone: '/assets/items/breachstone.webp',
  'Breach Splinter': '/assets/items/breach-splinter.webp',
  'Simulacrum Splinter': '/assets/items/simulacrum-splinter.webp',
  'Audience with the King': '/assets/items/audience-with-the-king.webp',
  'Crisis Fragment': '/assets/items/crisis-fragment.webp',

  // Related Currency & Endgame Map Items (Sections 1 & 18)
  Gold: '/assets/items/currency-exchange.webp',
  Waystone: '/assets/items/waystone.webp',
  'Precursor Tablet': '/assets/items/precursor-tablet.webp',
  Simulacrum: '/assets/items/simulacrum.webp',
};

/**
 * Full combined icon catalog (skills, spells, support gems, spirit buffs, keystones, classes,
 * ascendancies, orbs, currencies, runes, essences, distilled emotions, and endgame items).
 */
export const ITEM_ICON_BY_EN: Record<string, string> = {
  ...SKILL_AND_PASSIVE_ICONS_BY_EN,
  ...CURRENCY_AND_ITEM_ICONS_BY_EN,
};

// Backwards-compatible alias
export const ORB_ICON_BY_EN = ITEM_ICON_BY_EN;

const ITEM_ICON_BY_LOWER_EN: Record<string, string> = Object.entries(ITEM_ICON_BY_EN).reduce(
  (acc, [name, iconPath]) => {
    acc[name.toLowerCase()] = iconPath;
    return acc;
  },
  {} as Record<string, string>
);

/**
 * Returns the local WebP icon path for a mapped Path of Exile 2 dictionary term, or null if unavailable.
 */
export function getOrbIconPath(enName: string): string | null {
  if (!enName) return null;
  const normalized = enName.trim().replace(/[’`]/g, "'").toLowerCase();
  return ITEM_ICON_BY_LOWER_EN[normalized] ?? null;
}
