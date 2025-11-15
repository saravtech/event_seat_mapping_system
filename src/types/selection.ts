import type { SeatWithInfo } from './venue';

export interface SelectedSeat {
  seatId: string;
  sectionId: string;
  sectionLabel: string;
  rowIndex: number;
  col: number;
  price: number;
  selectedAt: number;
}

export interface SelectionState {
  selectedSeats: SelectedSeat[];
  maxSelections: number;
  subtotal: number;
}

export type SelectionAction =
  | { type: 'SELECT_SEAT'; seat: SeatWithInfo }
  | { type: 'DESELECT_SEAT'; seatId: string }
  | { type: 'CLEAR_SELECTION' }
  | { type: 'LOAD_SELECTION'; seats: SelectedSeat[] };

export interface SelectionActions {
  selectSeat: (seat: SeatWithInfo) => void;
  deselectSeat: (seatId: string) => void;
  clearSelection: () => void;
  isSelected: (seatId: string) => boolean;
  canSelectMore: () => boolean;
}

