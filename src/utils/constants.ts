export const MAX_SELECTIONS = 8;
export const STORAGE_KEY_PREFIX = 'event-seating-selection';
export const SELECTED_SEATS_STORAGE_KEY = 'selectedSeatIds';
export const DEBOUNCE_DELAY_MS = 300;
export const SEAT_RADIUS = 10;
export const SEAT_STROKE_WIDTH = 2.5;

// Price tiers mapping (can be customized per venue)
// This mapping converts priceTier numbers to actual prices in dollars
// Documented in README as an assumption
export const PRICE_BY_TIER: Record<number, number> = {
  1: 120,
  2: 90,
  3: 60,
};

// Legacy alias for backward compatibility
export const PRICE_TIERS = PRICE_BY_TIER;

// Heat map color mapping by price tier
export const HEATMAP_COLORS: Record<number, { fill: string; stroke: string }> = {
  1: { fill: '#dc2626', stroke: '#991b1b' }, // Red for tier 1 (highest price)
  2: { fill: '#f59e0b', stroke: '#d97706' }, // Amber for tier 2 (medium price)
  3: { fill: '#10b981', stroke: '#059669' }, // Green for tier 3 (lowest price)
};

