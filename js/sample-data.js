var DEFAULT_PANTRY = [
  { id: 'ing-cocoa', name: 'Cocoa Powder (Dutch-Process)', packQty: 1, packUnit: 'kg', packPrice: 18.00 },
  { id: 'ing-flour', name: 'All-Purpose Flour', packQty: 5, packUnit: 'kg', packPrice: 8.50 },
  { id: 'ing-sugar', name: 'Granulated White Sugar', packQty: 2, packUnit: 'kg', packPrice: 4.20 },
  { id: 'ing-butter', name: 'Unsalted Butter', packQty: 1, packUnit: 'lb', packPrice: 5.50 },
  { id: 'ing-milk', name: 'Whole Milk', packQty: 1, packUnit: 'L', packPrice: 2.10 },
  { id: 'ing-eggs', name: 'Large Eggs', packQty: 30, packUnit: 'pcs', packPrice: 7.50 },
  { id: 'ing-vanilla', name: 'Pure Vanilla Extract', packQty: 250, packUnit: 'ml', packPrice: 16.00 },
  { id: 'ing-choc', name: 'Dark Couverture Chocolate (70%)', packQty: 2.5, packUnit: 'kg', packPrice: 34.00 },
  { id: 'ing-cream', name: 'Heavy Whipping Cream', packQty: 1, packUnit: 'L', packPrice: 6.20 },
  { id: 'ing-bp', name: 'Baking Powder', packQty: 500, packUnit: 'g', packPrice: 4.80 }
];

var SAMPLE_RECIPES = [
  {
    id: 'rec-fudge-cake',
    name: 'Signature Dark Chocolate Fudge Cake',
    category: 'Cakes & Tortes',
    servings: 12,
    items: [
      { id: 'row-1', ingredientId: 'ing-cocoa', qty: 85, unit: 'g' },
      { id: 'row-2', ingredientId: 'ing-flour', qty: 240, unit: 'g' },
      { id: 'row-3', ingredientId: 'ing-sugar', qty: 300, unit: 'g' },
      { id: 'row-4', ingredientId: 'ing-butter', qty: 180, unit: 'g' },
      { id: 'row-5', ingredientId: 'ing-milk', qty: 240, unit: 'ml' },
      { id: 'row-6', ingredientId: 'ing-eggs', qty: 3, unit: 'pcs' },
      { id: 'row-7', ingredientId: 'ing-choc', qty: 200, unit: 'g' },
      { id: 'row-8', ingredientId: 'ing-cream', qty: 200, unit: 'ml' },
      { id: 'row-9', ingredientId: 'ing-vanilla', qty: 2, unit: 'tsp' },
      { id: 'row-10', ingredientId: 'ing-bp', qty: 10, unit: 'g' }
    ],
    includeExtras: true,
    extras: { packaging: 2.50, labor: 10.00, overheadPct: 5 },
    pricingMode: 'multiplier',
    multiplier: 2.8,
    marginPct: 64
  },
  {
    id: 'rec-vanilla-cupcakes',
    name: 'Madagascar Vanilla Bean Cupcakes (Box of 24)',
    category: 'Cupcakes & Cookies',
    servings: 24,
    items: [
      { id: 'v-1', ingredientId: 'ing-flour', qty: 360, unit: 'g' },
      { id: 'v-2', ingredientId: 'ing-sugar', qty: 320, unit: 'g' },
      { id: 'v-3', ingredientId: 'ing-butter', qty: 250, unit: 'g' },
      { id: 'v-4', ingredientId: 'ing-eggs', qty: 4, unit: 'pcs' },
      { id: 'v-5', ingredientId: 'ing-milk', qty: 250, unit: 'ml' },
      { id: 'v-6', ingredientId: 'ing-vanilla', qty: 1, unit: 'tbsp' },
      { id: 'v-7', ingredientId: 'ing-bp', qty: 12, unit: 'g' }
    ],
    includeExtras: true,
    extras: { packaging: 3.20, labor: 8.00, overheadPct: 5 },
    pricingMode: 'multiplier',
    multiplier: 3.0,
    marginPct: 67
  }
];

function getRelativeDateStr(offsetDays) {
  var d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
}

var SAMPLE_CAKE_SVG_1 = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240">' +
  '<rect width="320" height="240" fill="#FDF2F0"/>' +
  '<rect x="85" y="130" width="150" height="65" rx="10" fill="#FFFDFB" stroke="#E2D5CC" stroke-width="2"/>' +
  '<rect x="110" y="78" width="100" height="52" rx="8" fill="#FFFDFB" stroke="#E2D5CC" stroke-width="2"/>' +
  '<circle cx="135" cy="74" r="9" fill="#C85A32"/><circle cx="155" cy="70" r="10" fill="#9E2A2B"/><circle cx="176" cy="74" r="9" fill="#3D6B52"/>' +
  '<text x="160" y="218" font-family="sans-serif" font-size="12" font-weight="bold" fill="#6E645B" text-anchor="middle">2-Tier Berry Buttercream Ref</text>' +
  '</svg>'
);

var SAMPLE_ORDERS = [
  {
    id: 'ord-sample-1',
    type: 'cake',
    clientName: 'Fatou & Lamin Touray',
    clientPhone: '+220 784 2210',
    eventDate: getRelativeDateStr(3),
    eventTime: '15:00',
    status: 'Confirmed',
    title: '2-Tier Vanilla Berry Celebration Cake',
    cakeSpecs: {
      size: '2-Tier (8-inch + 6-inch), serves 35',
      flavor: 'Madagascar Vanilla Bean & Lemon Zest',
      filling: 'Fresh Strawberry Compote + Swiss Meringue Buttercream',
      inscription: '"Happy Anniversary Fatou & Lamin"',
      dietary: ['Halal', 'Nut-Free']
    },
    cateringSpecs: { guests: 35, style: 'Buffet / Chafing Dishes', menuNotes: '' },
    customDetails: '',
    photos: [SAMPLE_CAKE_SVG_1],
    fulfillment: 'Delivery',
    mapsLocation: '13.4385, -16.7192',
    address: 'Kerr Serign, off Bertil Harding Highway, blue gate after pharmacy',
    totalPrice: 165.00,
    depositPaid: 100.00,
    notes: 'Deliver 1 hour before reception; gold acrylic topper provided by client.'
  },
  {
    id: 'ord-sample-2',
    type: 'catering',
    clientName: 'Atlantic Tech Hub Lunch',
    clientPhone: '+220 391 8840',
    eventDate: getRelativeDateStr(6),
    eventTime: '12:30',
    status: 'In Prep',
    title: 'Executive Team Lunch — 45 Guests',
    cakeSpecs: { size: '', flavor: '', filling: '', inscription: '', dietary: [] },
    cateringSpecs: {
      guests: 45,
      style: 'Buffet / Chafing Dishes',
      menuNotes: 'Chicken & Vermicelli with caramelized onions on the side, roasted plantains, fresh garden salad, and 24 Vanilla Bean Cupcakes.'
    },
    customDetails: '',
    photos: [],
    fulfillment: 'Delivery',
    mapsLocation: '13.4452, -16.7248',
    address: 'Senegambia Strip, Kololi — 2nd floor conference suite',
    totalPrice: 420.00,
    depositPaid: 420.00,
    notes: 'Include 2 chafing dishes, sterno fuel, serving spoons, and biodegradable plates.'
  }
];

var SAMPLE_SCALE_LOGS = [
  {
    id: 'scale-sample-1',
    title: 'Chicken & Vermicelli with Caramelized Onions',
    originalPortions: 200,
    eventDate: getRelativeDateStr(-14),
    notes: 'First large wedding reception batch! Overall portions were spot-on with ~5 trays left over. Caramelized onions cooked down more than expected, so +10% onions is ideal next time.',
    items: [
      { id: 'sc-1', name: 'Chicken Pieces (Thighs & Drumsticks)', qty: 45, unit: 'kg', totalCost: 180.00, feedback: 'Just right (~5 portions left)', adjustPct: 0 },
      { id: 'sc-2', name: 'Vermicelli Noodles', qty: 20, unit: 'kg', totalCost: 48.00, feedback: 'Perfect yield', adjustPct: 0 },
      { id: 'sc-3', name: 'Red & Yellow Onions (for onion sauce)', qty: 25, unit: 'kg', totalCost: 30.00, feedback: 'Slightly low — add +10% next time', adjustPct: 10 },
      { id: 'sc-4', name: 'Vegetable Cooking Oil', qty: 10, unit: 'L', totalCost: 22.00, feedback: '1.5L remained — can trim -10%', adjustPct: -10 },
      { id: 'sc-5', name: 'All-Purpose Seasoning, Stock & Spices', qty: 3, unit: 'kg', totalCost: 18.00, feedback: 'Spot on', adjustPct: 0 },
      { id: 'sc-6', name: 'Foil Takeaway Trays & Lids', qty: 200, unit: 'pcs', totalCost: 36.00, feedback: 'Buy +5% buffer for damaged lids', adjustPct: 5 }
    ]
  }
];
