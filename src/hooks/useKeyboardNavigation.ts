import { useEffect, useRef, useCallback } from 'react';
import type { SeatWithInfo } from '../types';

interface UseKeyboardNavigationOptions {
  seats: SeatWithInfo[];
  onSelect: (seat: SeatWithInfo) => void;
  onDeselect: (seatId: string) => void;
  isSelected: (seatId: string) => boolean;
  enabled?: boolean;
}

/**
 * Hook for keyboard navigation between seats
 * Arrow keys to navigate, Enter/Space to select
 */
export function useKeyboardNavigation({
  seats,
  onSelect,
  onDeselect,
  isSelected,
  enabled = true,
}: UseKeyboardNavigationOptions) {
  const focusedIndexRef = useRef<number>(-1);
  const seatRefsRef = useRef<Map<string, HTMLElement>>(new Map());

  const registerSeatRef = useCallback((seatId: string, element: HTMLElement | null) => {
    if (element) {
      seatRefsRef.current.set(seatId, element);
    } else {
      seatRefsRef.current.delete(seatId);
    }
  }, []);

  const focusSeat = useCallback((index: number) => {
    if (index < 0 || index >= seats.length) return;
    
    const seat = seats[index];
    const element = seatRefsRef.current.get(seat.id);
    if (element) {
      element.focus();
      focusedIndexRef.current = index;
    }
  }, [seats]);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const { key } = e;
      const currentIndex = focusedIndexRef.current;

      // Arrow keys navigation
      if (key === 'ArrowUp' || key === 'ArrowDown' || key === 'ArrowLeft' || key === 'ArrowRight') {
        e.preventDefault();
        
        if (currentIndex === -1) {
          // Start navigation from first seat
          focusSeat(0);
          return;
        }

        // Simple navigation: move to next/previous seat
        // For more sophisticated navigation, you could calculate nearest seat based on direction
        if (key === 'ArrowRight' || key === 'ArrowDown') {
          focusSeat(Math.min(currentIndex + 1, seats.length - 1));
        } else {
          focusSeat(Math.max(currentIndex - 1, 0));
        }
        return;
      }

      // Select/deselect with Enter or Space
      if ((key === 'Enter' || key === ' ') && currentIndex >= 0) {
        e.preventDefault();
        const seat = seats[currentIndex];
        if (isSelected(seat.id)) {
          onDeselect(seat.id);
        } else {
          onSelect(seat);
        }
      }

      // Escape to deselect all or blur
      if (key === 'Escape') {
        const element = seatRefsRef.current.get(seats[currentIndex]?.id);
        if (element) {
          element.blur();
          focusedIndexRef.current = -1;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [enabled, seats, onSelect, onDeselect, isSelected, focusSeat]);

  return { registerSeatRef };
}

