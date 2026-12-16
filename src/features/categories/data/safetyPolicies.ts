import type { ProhibitedCategoryPolicy } from '../types/category';

export const PROHIBITED_GOODS_POLICIES: ProhibitedCategoryPolicy[] = [
  {
    id: 'illegal_goods',
    label: 'Illegal or Stolen Goods',
    reason: 'Items prohibited by international or local law, or lacking rightful ownership.',
    blockedKeywords: ['stolen', 'contraband', 'illegal'],
  },
  {
    id: 'weapons_ammunition',
    label: 'Weapons & Ammunition',
    reason: 'Firearms, ammunition, tactical blades, tasers, and weapon parts are banned on VYLO.',
    blockedKeywords: ['firearm', 'handgun', 'rifle', 'ammunition', 'ammo', 'bullet', 'switchblade', 'taser'],
  },
  {
    id: 'explosives_hazardous',
    label: 'Explosives & Hazardous Materials',
    reason: 'Fireworks, flammables, toxic chemicals, and pressurized explosives cannot be listed.',
    blockedKeywords: ['explosive', 'dynamite', 'firework', 'gunpowder', 'toxic chemical'],
  },
  {
    id: 'recreational_drugs',
    label: 'Recreational Drugs & Paraphernalia',
    reason: 'Controlled substances, cannabis products, and illicit drug paraphernalia are prohibited.',
    blockedKeywords: ['cocaine', 'heroin', 'meth', 'mdma', 'cannabis', 'marijuana', 'weed', 'bong'],
  },
  {
    id: 'prescription_medicines',
    label: 'Prescription Medicines & Medical Devices',
    reason: 'Prescription pharmaceuticals and regulated medical hardware require licensed pharmacy channels.',
    blockedKeywords: ['prescription', 'antibiotic', 'opioid', 'oxycodone', 'xanax', 'adderall', 'insulin'],
  },
  {
    id: 'tobacco_nicotine',
    label: 'Tobacco, Vapes & Nicotine Products',
    reason: 'Cigarettes, e-liquids, vapes, and nicotine pouches are restricted across international borders.',
    blockedKeywords: ['cigarette', 'tobacco', 'vape', 'e-cigarette', 'nicotine', 'juul'],
  },
  {
    id: 'counterfeit_replica',
    label: 'Counterfeit & Replica Goods',
    reason: 'Unauthorized replicas, knock-offs, and trademark-infringing goods violate VYLO authenticity standards.',
    blockedKeywords: ['counterfeit', 'fake designer', '1:1 replica', 'knockoff', 'aaa replica'],
  },
  {
    id: 'live_animals',
    label: 'Live Animals & Regulated Wildlife',
    reason: 'Live pets, livestock, and regulated wildlife products cannot be sold; only pet accessories and care items are permitted.',
    blockedKeywords: ['live puppy', 'live kitten', 'live dog', 'live cat', 'live reptile', 'ivory', 'tortoiseshell'],
  },
];

export const CATEGORY_POLICY_NOTES: Record<string, string> = {
  food_drink:
    'Food & Drink listings are currently paused while VYLO completes food-safety, allergen labeling, and regional cold-chain compliance review.',
  family_kids:
    'Safety notice: Car seats, cribs, and strollers must meet current safety standards, include intact harness hardware, and have no active recalls.',
  beauty_personal_care:
    'Compliance notice: Cosmetics and skincare must be sealed or clearly labeled with batch/expiry info. Prescription dermatological items are prohibited.',
  pet_supplies:
    'Marketplace rule: Only pet accessories, beds, toys, and sealed supplies are allowed. Live animal sales and prohibited wildlife items are strictly banned.',
  other_misc:
    'Listing guidance: Please choose a specific category above whenever possible so buyers can filter by sizing, condition, and specs.',
};

export function detectProhibitedContent(text: string): ProhibitedCategoryPolicy | null {
  const normalized = text.toLowerCase();
  for (const policy of PROHIBITED_GOODS_POLICIES) {
    if (policy.blockedKeywords.some((kw) => normalized.includes(kw))) {
      return policy;
    }
  }
  return null;
}
