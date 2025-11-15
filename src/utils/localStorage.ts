import type { SelectedSeat } from '../types';

const STORAGE_KEY_PREFIX = 'event-seating-selection';

export function getStorageKey(venueId: string): string {
  return `${STORAGE_KEY_PREFIX}-${venueId}`;
}

export function loadSelection(venueId: string): SelectedSeat[] {
  try {
    const key = getStorageKey(venueId);
    const stored = localStorage.getItem(key);
    if (stored) {
      const parsed = JSON.parse(stored);
      // Validate structure
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (error) {
    console.warn('Failed to load selection from localStorage:', error);
  }
  return [];
}

export function saveSelection(venueId: string, seats: SelectedSeat[]): void {
  try {
    const key = getStorageKey(venueId);
    localStorage.setItem(key, JSON.stringify(seats));
  } catch (error) {
    console.warn('Failed to save selection to localStorage:', error);
    // Handle quota exceeded or disabled localStorage
  }
}

export function clearSelection(venueId: string): void {
  try {
    const key = getStorageKey(venueId);
    localStorage.removeItem(key);
  } catch (error) {
    console.warn('Failed to clear selection from localStorage:', error);
  }
}

