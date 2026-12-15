import {
  Bike,
  Briefcase,
  Factory,
  Hammer,
  HardHat,
  Paintbrush,
  ShieldCheck,
  Sparkles,
  Sprout,
  TreePine,
  Truck,
  UtensilsCrossed,
  Wrench,
  Zap,
} from 'lucide-react';

/** Maps category slugs (from the API) or names to Lucide icons. */
const ICONS_BY_SLUG = {
  construction: HardHat,
  electrician: Zap,
  plumber: Wrench,
  painter: Paintbrush,
  carpenter: Hammer,
  cleaner: Sparkles,
  agriculture: Sprout,
  delivery: Bike,
  driver: Truck,
  security: ShieldCheck,
  hotel: UtensilsCrossed,
  factory: Factory,
  gardener: TreePine,
  other: Briefcase,
};

/** Name -> slug for categories returned by the jobs API. */
export const CATEGORY_SLUGS = {
  'Construction Workers': 'construction',
  Electricians: 'electrician',
  Plumbers: 'plumber',
  Painters: 'painter',
  Carpenters: 'carpenter',
  Cleaners: 'cleaner',
  'Agricultural Workers': 'agriculture',
  'Delivery Workers': 'delivery',
  Drivers: 'driver',
  'Security Guards': 'security',
  'Hotel and Restaurant Workers': 'hotel',
  'Factory Workers': 'factory',
  Gardeners: 'gardener',
  'Other Daily-Wage Jobs': 'other',
};

export function categoryIcon(slugOrName) {
  const slug = CATEGORY_SLUGS[slugOrName] || slugOrName;
  return ICONS_BY_SLUG[slug] || Briefcase;
}

export default categoryIcon;
