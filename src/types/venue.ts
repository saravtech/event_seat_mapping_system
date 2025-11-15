/**
 * Seat status union type
 * - available: Seat is available for selection
 * - reserved: Seat is reserved (not available)
 * - sold: Seat has been sold (not available)
 * - held: Seat is temporarily held (not available)
 */
export type SeatStatus = 'available' | 'reserved' | 'sold' | 'held';

/**
 * Map configuration for the venue SVG dimensions
 */
export interface MapConfig {
  width: number;
  height: number;
}

/**
 * Transform configuration for section positioning and scaling
 */
export interface SectionTransform {
  x: number;
  y: number;
  scale: number;
}

/**
 * Individual seat definition
 */
export interface Seat {
  id: string;
  col: number;
  x: number;
  y: number;
  priceTier: number;
  status: SeatStatus;
}

/**
 * Row definition containing multiple seats
 */
export interface Row {
  index: number;
  seats: Seat[];
}

/**
 * Section definition containing multiple rows
 */
export interface Section {
  id: string;
  label: string;
  transform: SectionTransform;
  rows: Row[];
}

/**
 * Complete venue definition
 */
export interface Venue {
  venueId: string;
  name: string;
  map: MapConfig;
  sections: Section[];
}

/**
 * Extended seat with section and row information
 * Useful for components that need full context about a seat's location
 */
export interface SeatWithSectionRowInfo extends Seat {
  sectionId: string;
  sectionLabel: string;
  rowIndex: number;
  price: number; // Derived from priceTier via PRICE_TIERS mapping
}

/**
 * @deprecated Use SeatWithSectionRowInfo instead
 * Kept for backward compatibility during migration
 */
export type SeatWithInfo = SeatWithSectionRowInfo;
