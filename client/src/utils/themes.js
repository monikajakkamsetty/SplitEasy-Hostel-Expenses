export const GROUP_THEMES = {
  trip: {
    id: 'trip',
    label: 'Trip',
    emoji: '✈️',
    defaultTitle: 'Goa Weekend Trip',
    placeholderDesc: 'e.g., Dinner at beach shack, Scooter rental',
    accent: '#0d9488',
    accentHover: '#0f766e',
    accentSoft: '#f0fdfa',
    accentBorder: '#99f6e4',
    accentText: '#115e59',
  },
  hostel: {
    id: 'hostel',
    label: 'Hostel',
    emoji: '🛏️',
    defaultTitle: 'Hostel Room 204',
    placeholderDesc: 'e.g., Midnight Maggi & chai, Laundry detergent',
    accent: '#4f46e5',
    accentHover: '#4338ca',
    accentSoft: '#eef2ff',
    accentBorder: '#c7d2fe',
    accentText: '#3730a3',
  },
  flat: {
    id: 'flat',
    label: 'Flat Rent',
    emoji: '🏠',
    defaultTitle: 'Flat 4B Monthly Bills',
    placeholderDesc: 'e.g., Wi-Fi bill, Electricity, Groceries',
    accent: '#d97706',
    accentHover: '#b45309',
    accentSoft: '#fffbeb',
    accentBorder: '#fde68a',
    accentText: '#92400e',
  },
  party: {
    id: 'party',
    label: 'Party',
    emoji: '🎉',
    defaultTitle: 'Saturday House Party',
    placeholderDesc: 'e.g., Pizza & snacks, Drinks, Decorations',
    accent: '#e11d48',
    accentHover: '#be123c',
    accentSoft: '#fff1f2',
    accentBorder: '#fecdd3',
    accentText: '#9f1239',
  },
};

export const CURRENCIES = [
  { symbol: '₹', label: 'INR (₹)' },
  { symbol: '$', label: 'USD ($)' },
  { symbol: '€', label: 'EUR (€)' },
  { symbol: '£', label: 'GBP (£)' },
];

export const PDF_EXAMPLE_DATA = {
  theme: 'trip',
  groupName: 'Weekend Hangout',
  currency: '₹',
  people: ['Aman', 'Riya', 'Karan'],
  expenses: [
    {
      description: 'Dinner',
      amount: 900,
      paidBy: 'Aman',
      sharedBy: ['Aman', 'Riya', 'Karan'],
    },
    {
      description: 'Snacks',
      amount: 300,
      paidBy: 'Riya',
      sharedBy: ['Aman', 'Riya', 'Karan'],
    },
  ],
};
