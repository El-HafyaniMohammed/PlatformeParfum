export function formatPrice(value) {
  const num = Number(value ?? 0);
  return `${num.toLocaleString('fr-MA', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })} MAD`;
}

export function formatGender(gender) {
  switch (gender) {
    case 'FEMME':
      return 'Femme';
    case 'HOMME':
      return 'Homme';
    case 'MIXTE':
      return 'Mixte';
    default:
      return gender || '—';
  }
}

export const ORDER_STATUS_META = {
  PENDING: { label: 'En attente', className: 'status-pending', next: ['CONFIRMED', 'CANCELLED'] },
  CONFIRMED: { label: 'Confirmée', className: 'status-confirmed', next: ['SHIPPED', 'CANCELLED'] },
  SHIPPED: { label: 'Expédiée', className: 'status-shipped', next: ['DELIVERED', 'CANCELLED'] },
  DELIVERED: { label: 'Livrée', className: 'status-delivered', next: [] },
  CANCELLED: { label: 'Annulée', className: 'status-cancelled', next: [] },
};

export const PAYMENT_STATUS_META = {
  UNPAID: { label: 'À régler à la livraison', className: 'pay-unpaid' },
  PAID: { label: 'Payée', className: 'pay-paid' },
};

export const PRESET_BOTTLE_IMAGES = [
  { label: 'Oud Impérial', url: '/assets/oud-imperial.jpg' },
  { label: "Rose de l'Atlas", url: '/assets/rose-atlas.jpg' },
  { label: 'Cèdre Nocturne', url: '/assets/cedre-nocturne.jpg' },
  { label: "Néroli d'Oranger", url: '/assets/neroli-oranger.jpg' },
  { label: 'Ambre Sultane', url: '/assets/ambre-sultane.jpg' },
  { label: 'Vétiver Sauvage', url: '/assets/vetiver-sauvage.jpg' },
  { label: 'Jasmin de Nuit', url: '/assets/jasmin-nuit.jpg' },
  { label: 'Cuir Sahara', url: '/assets/cuir-sahara.jpg' },
  { label: 'Figue & Santal', url: '/assets/figue-santal.jpg' },
  { label: 'Musc Blanc', url: '/assets/musc-blanc.jpg' },
];

export const VOLUME_PRESETS = [
  { label: '3 ml', value: 3 },
  { label: '5 ml', value: 5 },
  { label: '15 ml', value: 15 },
  { label: 'Parfum complet (100 ml)', value: 100 },
];

export const COMMON_FAMILIES = [
  'Oriental Boisé',
  'Oriental',
  'Boisé',
  'Floral',
  'Hespéridé',
  'Aromatique',
  'Cuir',
  'Musqué',
  'Chypré',
  'Fougère',
  'Gourmand',
  'Ambré',
  'Aquatique',
];

export const COMMON_TOP_NOTES = [
  'Bergamote',
  'Citron de Sicile',
  'Mandarine',
  'Pamplemousse',
  'Poivre rose',
  'Poivre noir',
  'Safran',
  'Cardamome',
  'Néroli',
  'Lavande',
  'Menthe',
  'Poire',
  'Litchi',
  'Aldéhydes',
];

export const COMMON_HEART_NOTES = [
  'Rose de Damas',
  'Rose centifolia',
  'Jasmin sambac',
  "Fleur d'oranger",
  'Tubéreuse',
  'Iris',
  'Ylang-ylang',
  'Pivoine',
  'Oud',
  "Cèdre de l'Atlas",
  'Encens',
  'Géranium',
  'Cannelle',
  'Figue',
];

export const COMMON_BASE_NOTES = [
  'Ambre gris',
  'Vanille',
  'Musc blanc',
  'Bois de santal',
  'Vétiver',
  'Patchouli',
  'Fève tonka',
  'Cuir',
  'Benjoin',
  'Labdanum',
  'Mousse de chêne',
  'Ambroxan',
  'Bois de cachemire',
  'Cèdre blanc',
];
