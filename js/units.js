// -----------------------------------------------------------------------
// 1. UNIT CONVERSION & BAKING DENSITY ENGINE
// -----------------------------------------------------------------------
var UNIT_META = {
  g:       { family: 'weight', toBase: 1, label: 'g' },
  kg:      { family: 'weight', toBase: 1000, label: 'kg' },
  oz:      { family: 'weight', toBase: 28.3495, label: 'oz' },
  lb:      { family: 'weight', toBase: 453.592, label: 'lb' },
  ml:      { family: 'volume', toBase: 1, label: 'ml' },
  L:       { family: 'volume', toBase: 1000, label: 'L' },
  tsp:     { family: 'volume', toBase: 4.92892, label: 'tsp' },
  tbsp:    { family: 'volume', toBase: 14.7868, label: 'tbsp' },
  'fl oz': { family: 'volume', toBase: 29.5735, label: 'fl oz' },
  cup:     { family: 'volume', toBase: 236.588, label: 'cup' },
  pcs:     { family: 'count',  toBase: 1, label: 'pcs' }
};

function inferDensityGPerMl(ingredientName) {
  var name = (ingredientName || '').toLowerCase();
  if (name.indexOf('cocoa') !== -1) return 0.52;
  if (name.indexOf('flour') !== -1) return 0.53;
  if (name.indexOf('powdered sugar') !== -1 || name.indexOf('icing sugar') !== -1) return 0.56;
  if (name.indexOf('brown sugar') !== -1) return 0.85;
  if (name.indexOf('sugar') !== -1) return 0.85;
  if (name.indexOf('butter') !== -1) return 0.96;
  if (name.indexOf('honey') !== -1 || name.indexOf('syrup') !== -1) return 1.42;
  if (name.indexOf('oil') !== -1) return 0.92;
  if (name.indexOf('milk') !== -1 || name.indexOf('cream') !== -1 || name.indexOf('water') !== -1) return 1.03;
  return 1.0;
}

// "problem" says why a cost could not be worked out: 'missing' (the ingredient is not in
// the pantry) or 'units' (the units cannot be converted). It is '' when the cost is known,
// so a cost of 0 with no problem really does cost nothing.
function calculateIngredientLineCost(ingredient, usedQty, usedUnit) {
  if (!usedQty || usedQty <= 0) {
    return { cost: 0, note: '', isCrossUnit: false, problem: '' };
  }
  if (!ingredient) {
    return { cost: 0, note: '', isCrossUnit: false, problem: 'missing' };
  }

  var buyMeta = UNIT_META[ingredient.packUnit] || UNIT_META.g;
  var useMeta = UNIT_META[usedUnit] || UNIT_META.g;
  var pricePerPackBase = ingredient.packPrice / (ingredient.packQty * buyMeta.toBase);

  if (buyMeta.family === useMeta.family) {
    var usedInBase = usedQty * useMeta.toBase;
    return {
      cost: usedInBase * pricePerPackBase,
      note: '',
      isCrossUnit: false,
      problem: ''
    };
  }

  var density = ingredient.density || inferDensityGPerMl(ingredient.name);
  if (buyMeta.family === 'weight' && useMeta.family === 'volume') {
    var usedMl = usedQty * useMeta.toBase;
    var equivalentGrams = usedMl * density;
    return {
      cost: equivalentGrams * pricePerPackBase,
      note: '≈ ' + equivalentGrams.toFixed(0) + 'g',
      isCrossUnit: true,
      problem: ''
    };
  }

  if (buyMeta.family === 'volume' && useMeta.family === 'weight') {
    var usedGrams = usedQty * useMeta.toBase;
    var equivalentMl = usedGrams / density;
    return {
      cost: equivalentMl * pricePerPackBase,
      note: '≈ ' + equivalentMl.toFixed(0) + 'ml',
      isCrossUnit: true,
      problem: ''
    };
  }

  return { cost: 0, note: '', isCrossUnit: true, problem: 'units' };
}

function isSoldByPiece(ingredient) {
  var meta = UNIT_META[ingredient.packUnit];
  return !!meta && meta.family === 'count';
}

// The unit a recipe row should use after she switches it to another ingredient.
// earlierUnit is what the row used before it became pcs, if that is known.
function chooseUnitAfterSwitch(ingredient, currentUnit, earlierUnit) {
  if (isSoldByPiece(ingredient)) return 'pcs';
  // Without an earlier unit, keep pcs. The row then says "Cost unknown" and asks her to
  // choose, because a guess such as 3 kg or 3 g would look like a real cost.
  if (currentUnit === 'pcs') return earlierUnit || 'pcs';
  return currentUnit;
}

function getNormalizedUnitDisplay(ingredient) {
  var meta = UNIT_META[ingredient.packUnit];
  if (!meta || ingredient.packQty <= 0) return CURRENCY_SYMBOL + '0.00';
  var baseUnits = ingredient.packQty * meta.toBase;
  var costPerBase = ingredient.packPrice / baseUnits;

  if (meta.family === 'weight') {
    return CURRENCY_SYMBOL + (costPerBase * 100).toFixed(2) + ' / 100g';
  }
  if (meta.family === 'volume') {
    return CURRENCY_SYMBOL + (costPerBase * 100).toFixed(2) + ' / 100ml';
  }
  return CURRENCY_SYMBOL + costPerBase.toFixed(2) + ' / pc';
}
