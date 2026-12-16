import type { OrderRecord } from '../types';

function daysAgoIso(daysAgo: number, hour = 14): string {
  const date = new Date();
  date.setHours(hour, 15, 0, 0);
  date.setDate(date.getDate() - daysAgo);
  return date.toISOString();
}

export function createInitialOrders(): OrderRecord[] {
  const seedSpecs: Array<{
    id: string;
    daysAgo: number;
    hour: number;
    customerName: string;
    shippingCity: string;
    marketRegion: OrderRecord['marketRegion'];
    items: OrderRecord['items'];
  }> = [
    {
      id: '#VYL-4821',
      daysAgo: 0,
      hour: 11,
      customerName: 'Mina Takahashi',
      shippingCity: 'Tokyo',
      marketRegion: 'Japan',
      items: [
        {
          productId: 'prod-analog-synth',
          title: 'Terra M-1 Portable Analog Synthesizer',
          variant: 'Walnut Trim',
          quantity: 1,
          unitPrice: 340,
        },
        {
          productId: 'prod-pour-over',
          title: 'Kuro Speckled Stoneware Pour-Over Set',
          variant: 'Ash Gray (300ml)',
          quantity: 2,
          unitPrice: 78,
        },
      ],
    },
    {
      id: '#VYL-4817',
      daysAgo: 1,
      hour: 16,
      customerName: 'Lucas Lindqvist',
      shippingCity: 'Stockholm',
      marketRegion: 'EU',
      items: [
        {
          productId: 'prod-oak-lounge-chair',
          title: 'Nordhavn Woven Paper-Cord & Pale Oak Lounge Chair',
          variant: 'Soaped Oak',
          quantity: 1,
          unitPrice: 790,
        },
      ],
    },
    {
      id: '#VYL-4809',
      daysAgo: 2,
      hour: 13,
      customerName: 'Claire Moreau',
      shippingCity: 'Paris',
      marketRegion: 'EU',
      items: [
        {
          productId: 'prod-leather-bag',
          title: 'Tuscan Saddle Leather Weekender',
          variant: 'Cognac',
          quantity: 1,
          unitPrice: 420,
        },
        {
          productId: 'prod-botanical-parfum',
          title: 'Aurora Cedar & Bergamot Eau de Parfum',
          variant: '100ml Flacon',
          quantity: 1,
          unitPrice: 118,
        },
      ],
    },
    {
      id: '#VYL-4802',
      daysAgo: 3,
      hour: 18,
      customerName: 'Oliver Finch',
      shippingCity: 'London',
      marketRegion: 'UK',
      items: [
        {
          productId: 'prod-waxed-trench',
          title: 'Scottish Waxed Cotton Storm Trench Coat',
          variant: 'UK 40 (L)',
          quantity: 1,
          unitPrice: 340,
        },
        {
          productId: 'prod-suede-loafers',
          title: 'Hand-Welted Espresso Suede Penny Loafers',
          variant: 'UK 9',
          quantity: 1,
          unitPrice: 285,
        },
      ],
    },
    {
      id: '#VYL-4796',
      daysAgo: 4,
      hour: 10,
      customerName: 'Hannah Park',
      shippingCity: 'New York',
      marketRegion: 'US',
      items: [
        {
          productId: 'prod-custom-mech-keyboard',
          title: 'CNC Bead-Blasted Aluminum 65% Mechanical Keyboard',
          variant: 'Linear Oil Kings',
          quantity: 1,
          unitPrice: 275,
        },
        {
          productId: 'prod-espresso-grinder',
          title: 'Brushed Steel & Walnut Single-Dose Burr Grinder',
          variant: '64mm Espresso Burrs',
          quantity: 1,
          unitPrice: 460,
        },
      ],
    },
    {
      id: '#VYL-4788',
      daysAgo: 5,
      hour: 15,
      customerName: 'Jonas Weber',
      shippingCity: 'Berlin',
      marketRegion: 'EU',
      items: [
        {
          productId: 'prod-studio-headphones',
          title: 'Open-Back Planar Magnetic Studio Headphones',
          variant: '4.4mm Balanced + 6.35mm',
          quantity: 1,
          unitPrice: 410,
        },
      ],
    },
    {
      id: '#VYL-4781',
      daysAgo: 6,
      hour: 12,
      customerName: 'Sora Watanabe',
      shippingCity: 'Kyoto',
      marketRegion: 'Japan',
      items: [
        {
          productId: 'prod-linen-jacket',
          title: 'Unbleached Belgian Flax Chore Jacket',
          variant: 'Size M',
          quantity: 2,
          unitPrice: 165,
        },
        {
          productId: 'prod-merino-crewneck',
          title: 'Heavyweight Ribbed Oatmeal Merino Crewneck',
          variant: 'Size M',
          quantity: 1,
          unitPrice: 195,
        },
      ],
    },
    {
      id: '#VYL-4773',
      daysAgo: 8,
      hour: 17,
      customerName: 'Elena Rossi',
      shippingCity: 'Milan',
      marketRegion: 'EU',
      items: [
        {
          productId: 'prod-walnut-turntable',
          title: 'Terra Reference Belt-Drive Walnut Turntable',
          variant: 'Ortofon 2M Blue',
          quantity: 1,
          unitPrice: 680,
        },
      ],
    },
    {
      id: '#VYL-4765',
      daysAgo: 10,
      hour: 14,
      customerName: 'Noah Bennett',
      shippingCity: 'San Francisco',
      marketRegion: 'US',
      items: [
        {
          productId: 'prod-brass-lamp',
          title: 'Cantilever Spun Brass Task Lamp',
          variant: 'Natural Brass',
          quantity: 2,
          unitPrice: 245,
        },
      ],
    },
    {
      id: '#VYL-4758',
      daysAgo: 12,
      hour: 11,
      customerName: 'Freja Holm',
      shippingCity: 'Copenhagen',
      marketRegion: 'EU',
      items: [
        {
          productId: 'prod-espresso-grinder',
          title: 'Brushed Steel & Walnut Single-Dose Burr Grinder',
          variant: '64mm Filter Burrs',
          quantity: 1,
          unitPrice: 460,
        },
        {
          productId: 'prod-pour-over',
          title: 'Kuro Speckled Stoneware Pour-Over Set',
          variant: 'Warm Sand (500ml)',
          quantity: 1,
          unitPrice: 78,
        },
      ],
    },
    {
      id: '#VYL-4749',
      daysAgo: 15,
      hour: 19,
      customerName: 'Arthur Reid',
      shippingCity: 'Manchester',
      marketRegion: 'UK',
      items: [
        {
          productId: 'prod-suede-loafers',
          title: 'Hand-Welted Espresso Suede Penny Loafers',
          variant: 'UK 8',
          quantity: 1,
          unitPrice: 285,
        },
        {
          productId: 'prod-linen-jacket',
          title: 'Unbleached Belgian Flax Chore Jacket',
          variant: 'Size L',
          quantity: 1,
          unitPrice: 165,
        },
      ],
    },
    {
      id: '#VYL-4740',
      daysAgo: 18,
      hour: 12,
      customerName: 'Maya Chen',
      shippingCity: 'Seattle',
      marketRegion: 'US',
      items: [
        {
          productId: 'prod-oak-lounge-chair',
          title: 'Nordhavn Woven Paper-Cord & Pale Oak Lounge Chair',
          variant: 'Natural Oiled Oak',
          quantity: 1,
          unitPrice: 790,
        },
      ],
    },
    {
      id: '#VYL-4731',
      daysAgo: 21,
      hour: 15,
      customerName: 'Devon Brooks',
      shippingCity: 'Chicago',
      marketRegion: 'US',
      items: [
        {
          productId: 'prod-custom-mech-keyboard',
          title: 'CNC Bead-Blasted Aluminum 65% Mechanical Keyboard',
          variant: 'Tactile Silent Switches',
          quantity: 1,
          unitPrice: 275,
        },
        {
          productId: 'prod-botanical-parfum',
          title: 'Aurora Cedar & Bergamot Eau de Parfum',
          variant: '50ml Flacon',
          quantity: 2,
          unitPrice: 118,
        },
      ],
    },
    {
      id: '#VYL-4722',
      daysAgo: 24,
      hour: 16,
      customerName: 'Matteo Conti',
      shippingCity: 'Florence',
      marketRegion: 'EU',
      items: [
        {
          productId: 'prod-leather-bag',
          title: 'Tuscan Saddle Leather Weekender',
          variant: 'Espresso',
          quantity: 1,
          unitPrice: 420,
        },
      ],
    },
    {
      id: '#VYL-4714',
      daysAgo: 27,
      hour: 10,
      customerName: 'Ren Kobayashi',
      shippingCity: 'Osaka',
      marketRegion: 'Japan',
      items: [
        {
          productId: 'prod-analog-synth',
          title: 'Terra M-1 Portable Analog Synthesizer',
          variant: 'Smoked Ash Trim',
          quantity: 1,
          unitPrice: 340,
        },
        {
          productId: 'prod-merino-crewneck',
          title: 'Heavyweight Ribbed Oatmeal Merino Crewneck',
          variant: 'Size S',
          quantity: 1,
          unitPrice: 195,
        },
      ],
    },
    {
      id: '#VYL-4703',
      daysAgo: 32,
      hour: 14,
      customerName: 'Camille Laurent',
      shippingCity: 'Lyon',
      marketRegion: 'EU',
      items: [
        {
          productId: 'prod-walnut-turntable',
          title: 'Terra Reference Belt-Drive Walnut Turntable',
          variant: 'Ortofon 2M Blue',
          quantity: 1,
          unitPrice: 680,
        },
      ],
    },
    {
      id: '#VYL-4694',
      daysAgo: 36,
      hour: 11,
      customerName: 'Theo Vance',
      shippingCity: 'Brooklyn',
      marketRegion: 'US',
      items: [
        {
          productId: 'prod-brass-lamp',
          title: 'Cantilever Spun Brass Task Lamp',
          variant: 'Aged Bronze',
          quantity: 1,
          unitPrice: 245,
        },
        {
          productId: 'prod-pour-over',
          title: 'Kuro Speckled Stoneware Pour-Over Set',
          variant: 'Ash Gray (300ml)',
          quantity: 2,
          unitPrice: 78,
        },
      ],
    },
    {
      id: '#VYL-4685',
      daysAgo: 41,
      hour: 13,
      customerName: 'Imogen Patel',
      shippingCity: 'London',
      marketRegion: 'UK',
      items: [
        {
          productId: 'prod-studio-headphones',
          title: 'Open-Back Planar Magnetic Studio Headphones',
          variant: '4.4mm Balanced + 6.35mm',
          quantity: 1,
          unitPrice: 410,
        },
      ],
    },
    {
      id: '#VYL-4676',
      daysAgo: 47,
      hour: 17,
      customerName: 'Kaito Sato',
      shippingCity: 'Tokyo',
      marketRegion: 'Japan',
      items: [
        {
          productId: 'prod-espresso-grinder',
          title: 'Brushed Steel & Walnut Single-Dose Burr Grinder',
          variant: '64mm Espresso Burrs',
          quantity: 1,
          unitPrice: 460,
        },
      ],
    },
    {
      id: '#VYL-4668',
      daysAgo: 53,
      hour: 15,
      customerName: 'Astrid Lind',
      shippingCity: 'Oslo',
      marketRegion: 'EU',
      items: [
        {
          productId: 'prod-waxed-trench',
          title: 'Scottish Waxed Cotton Storm Trench Coat',
          variant: 'UK 38 (M)',
          quantity: 1,
          unitPrice: 340,
        },
      ],
    },
  ];

  return seedSpecs.map((spec) => {
    const subtotal = spec.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const shipping = subtotal === 0 || subtotal >= 250 ? 0 : 18;
    return {
      id: spec.id,
      createdAt: daysAgoIso(spec.daysAgo, spec.hour),
      customerName: spec.customerName,
      shippingCity: spec.shippingCity,
      marketRegion: spec.marketRegion,
      reservationType: 'Inquiry Reservation',
      items: spec.items,
      subtotal,
      shipping,
      total: subtotal + shipping,
    };
  });
}
