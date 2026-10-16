import type { TranslationKey } from './i18n';

export const PLACE_CATEGORIES: Array<{
  id: string;
  titleKey: TranslationKey;
  aliases: string[];
}> = [
  { id: 'nature', titleKey: 'nature', aliases: ['nature', 'природа', 'табиғат'] },
  {
    id: 'holyPlaces',
    titleKey: 'holyPlaces',
    aliases: ['holyplaces', 'holy_places', 'holy', 'spiritual', 'sacred', 'святые места', 'духовные / религиозные места', 'духовные/религиозные места', 'киелі орындар'],
  },
  { id: 'canyons', titleKey: 'canyons', aliases: ['canyons', 'canyon', 'каньоны', 'шатқалдар'] },
  { id: 'beaches', titleKey: 'beaches', aliases: ['beaches', 'beach', 'пляжи', 'жағажайлар'] },
  { id: 'history', titleKey: 'history', aliases: ['history', 'historical', 'история', 'тарих'] },
  { id: 'nearbyRoutes', titleKey: 'nearbyRoutes', aliases: ['nearbyroutes', 'nearby routes', 'routes', 'route', 'маршруты рядом', 'маршрут', 'жақын маршруттар'] },
];

const normalizeCategory = (value?: string | null) =>
  String(value || '').trim().toLowerCase().replace(/[_-]+/g, ' ');

export function resolvePlaceCategory(value?: string | null) {
  const normalizedValue = normalizeCategory(value);

  return PLACE_CATEGORIES.find((category) =>
    category.id.toLowerCase() === normalizedValue ||
    category.aliases.some((alias) => normalizeCategory(alias) === normalizedValue)
  );
}

export function isPlaceCategoryMatch(value: string | undefined, categoryId: string) {
  if (categoryId === 'all') return true;
  return resolvePlaceCategory(value)?.id === categoryId;
}

export function getPlaceCategoryLabel(
  value: string | undefined,
  translate: (key: TranslationKey) => string
) {
  const category = resolvePlaceCategory(value);
  return category ? translate(category.titleKey) : value || '';
}
