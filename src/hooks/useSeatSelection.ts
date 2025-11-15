import { useReducer, useEffect, useCallback, useMemo } from 'react';
import type { SelectionState, SelectionAction, SelectedSeat, SeatWithInfo, SelectionActions } from '../types';
import { MAX_SELECTIONS } from '../utils/constants';
import { loadSelection, saveSelection } from '../utils/localStorage';

function selectionReducer(
  state: SelectionState,
  action: SelectionAction
): SelectionState {
  switch (action.type) {
    case 'SELECT_SEAT': {
      const { seat } = action;
      
      // Check if already selected
      if (state.selectedSeats.some((s) => s.seatId === seat.id)) {
        return state;
      }
      
      // Check if max selections reached
      if (state.selectedSeats.length >= state.maxSelections) {
        return state;
      }
      
      // Check if seat is available
      if (seat.status !== 'available') {
        return state;
      }
      
      const newSeat: SelectedSeat = {
        seatId: seat.id,
        sectionId: seat.sectionId,
        sectionLabel: seat.sectionLabel,
        rowIndex: seat.rowIndex,
        col: seat.col,
        price: seat.price,
        selectedAt: Date.now(),
      };
      
      const newSelectedSeats = [...state.selectedSeats, newSeat];
      const subtotal = newSelectedSeats.reduce((sum, s) => sum + s.price, 0);
      
      return {
        ...state,
        selectedSeats: newSelectedSeats,
        subtotal,
      };
    }
    
    case 'DESELECT_SEAT': {
      const newSelectedSeats = state.selectedSeats.filter(
        (s) => s.seatId !== action.seatId
      );
      const subtotal = newSelectedSeats.reduce((sum, s) => sum + s.price, 0);
      
      return {
        ...state,
        selectedSeats: newSelectedSeats,
        subtotal,
      };
    }
    
    case 'CLEAR_SELECTION':
      return {
        ...state,
        selectedSeats: [],
        subtotal: 0,
      };
    
    case 'LOAD_SELECTION': {
      const subtotal = action.seats.reduce((sum, s) => sum + s.price, 0);
      return {
        ...state,
        selectedSeats: action.seats,
        subtotal,
      };
    }
    
    default:
      return state;
  }
}

const initialState: SelectionState = {
  selectedSeats: [],
  maxSelections: MAX_SELECTIONS,
  subtotal: 0,
};

export function useSeatSelection(venueId: string | null) {
  const [state, dispatch] = useReducer(selectionReducer, initialState);

  // Load from localStorage on mount
  useEffect(() => {
    if (!venueId) return;
    
    const stored = loadSelection(venueId);
    if (stored.length > 0) {
      dispatch({ type: 'LOAD_SELECTION', seats: stored });
    }
  }, [venueId]);

  // Save to localStorage on change (debounced)
  useEffect(() => {
    if (!venueId) return;
    
    const timeoutId = setTimeout(() => {
      saveSelection(venueId, state.selectedSeats);
    }, 300);
    
    return () => clearTimeout(timeoutId);
  }, [state.selectedSeats, venueId]);

  const selectSeat = useCallback((seat: SeatWithInfo) => {
    dispatch({ type: 'SELECT_SEAT', seat });
  }, []);

  const deselectSeat = useCallback((seatId: string) => {
    dispatch({ type: 'DESELECT_SEAT', seatId });
  }, []);

  const clearSelection = useCallback(() => {
    dispatch({ type: 'CLEAR_SELECTION' });
  }, []);

  const isSelected = useCallback(
    (seatId: string) => {
      return state.selectedSeats.some((s) => s.seatId === seatId);
    },
    [state.selectedSeats]
  );

  const canSelectMore = useMemo(() => {
    return state.selectedSeats.length < state.maxSelections;
  }, [state.selectedSeats.length]);

  const actions: SelectionActions = {
    selectSeat,
    deselectSeat,
    clearSelection,
    isSelected,
    canSelectMore,
  };

  return {
    ...state,
    ...actions,
  };
}

