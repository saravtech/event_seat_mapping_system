# Event Seating Map - Architecture Proposal

## Folder Structure

```
src/
├── components/
│   ├── SeatingMap/
│   │   ├── SeatingMap.tsx           # Main container component
│   │   ├── SeatingMapViewport.tsx   # Viewport with pan/zoom (if needed)
│   │   ├── SeatGroup.tsx            # Groups seats by section for optimization
│   │   ├── Seat.tsx                 # Individual seat component (memoized)
│   │   └── index.ts
│   ├── SeatDetails/
│   │   ├── SeatDetails.tsx          # Displays seat info on click/focus
│   │   └── index.ts
│   ├── SelectionSummary/
│   │   ├── SelectionSummary.tsx     # Shows selected seats + subtotal
│   │   └── index.ts
│   └── common/
│       ├── Button.tsx
│       └── LoadingSpinner.tsx
├── hooks/
│   ├── useSeatSelection.ts          # Selection state management
│   ├── useLocalStorage.ts           # localStorage persistence
│   ├── useVenueData.ts              # Load and parse venue.json
│   └── useKeyboardNavigation.ts     # Keyboard navigation for seats
├── types/
│   ├── venue.ts                     # Venue, Section, Row, Seat types
│   ├── selection.ts                 # Selection state types
│   └── index.ts
├── utils/
│   ├── seatUtils.ts                 # Seat helper functions
│   ├── localStorage.ts              # localStorage helpers
│   └── constants.ts                 # App constants (max selections, etc.)
├── App.tsx
├── main.tsx
└── vite-env.d.ts
public/
└── venue.json                       # Venue data file
```

## Main Components & Responsibilities

### 1. `SeatingMap` (Container)
- **Responsibilities:**
  - Loads venue data via `useVenueData` hook
  - Manages overall SVG container (width/height from venue data)
  - Renders `SeatGroup` components for each section
  - Handles viewport-level interactions (pan, zoom if needed)
  - Provides selection context to child components

### 2. `SeatGroup` (Optimization Component)
- **Responsibilities:**
  - Groups seats by section for better rendering performance
  - Uses React.memo to prevent unnecessary re-renders
  - Renders multiple `Seat` components efficiently
  - Can be used for section-level optimizations

### 3. `Seat` (Individual Seat)
- **Responsibilities:**
  - Renders single seat as SVG circle/rect at absolute x,y coordinates
  - Handles click and keyboard focus events
  - Applies visual state (available, selected, unavailable)
  - Emits selection events to parent
  - Fully memoized with `React.memo` and custom comparison
  - Accessible: aria-label, tabIndex, keyboard handlers

### 4. `SeatDetails`
- **Responsibilities:**
  - Displays seat information (section, row, seat number, price, status)
  - Shows on seat click/focus
  - Positioned near the selected seat or in a fixed panel
  - Accessible with proper ARIA attributes

### 5. `SelectionSummary`
- **Responsibilities:**
  - Displays list of selected seats (up to 8)
  - Shows subtotal calculation
  - Allows removal of selected seats
  - Persists to localStorage via hook

## TypeScript Data Types

### Venue Types (`types/venue.ts`)

```typescript
export interface Seat {
  id: string;              // Unique identifier
  section: string;         // Section name/ID
  row: string;            // Row identifier
  seat: string;           // Seat number
  x: number;              // Absolute X coordinate
  y: number;              // Absolute Y coordinate
  price: number;          // Seat price
  status: SeatStatus;     // 'available' | 'unavailable' | 'selected'
  category?: string;      // Optional category/class
}

export type SeatStatus = 'available' | 'unavailable' | 'selected' | 'reserved';

export interface Row {
  id: string;
  section: string;
  row: string;
  seats: Seat[];
}

export interface Section {
  id: string;
  name: string;
  rows: Row[];
}

export interface Venue {
  id: string;
  name: string;
  width: number;          // SVG width
  height: number;         // SVG height
  sections: Section[];
  // Flattened seat array for quick access
  seats?: Seat[];
}
```

### Selection Types (`types/selection.ts`)

```typescript
export interface SelectedSeat {
  seatId: string;
  section: string;
  row: string;
  seat: string;
  price: number;
  selectedAt: number;     // Timestamp for ordering
}

export interface SelectionState {
  selectedSeats: SelectedSeat[];
  maxSelections: number;  // Default: 8
  subtotal: number;
}

export interface SelectionActions {
  selectSeat: (seat: Seat) => void;
  deselectSeat: (seatId: string) => void;
  clearSelection: () => void;
  isSelected: (seatId: string) => boolean;
  canSelectMore: () => boolean;
}
```

## Performance Strategy for 15k Seats

### 1. **SVG Rendering Optimization**
- Use native SVG elements (`<circle>`, `<rect>`) instead of React components where possible
- Render seats directly in SVG, not as nested React components for each seat
- Consider using `<g>` groups for sections to enable section-level visibility toggles

### 2. **React Memoization**
- **`Seat` component**: Wrap with `React.memo` with custom comparison:
  ```typescript
  React.memo(Seat, (prev, next) => 
    prev.seat.status === next.seat.status &&
    prev.isSelected === next.isSelected &&
    prev.seat.x === next.seat.x &&
    prev.seat.y === next.seat.y
  )
  ```
- **`SeatGroup`**: Memoize groups to prevent re-rendering entire sections
- Use `useMemo` for filtered/transformed seat arrays

### 3. **Virtualization (If Needed)**
- For very large venues, consider viewport-based rendering
- Only render seats visible in current viewport + buffer zone
- Use libraries like `react-window` or custom implementation
- For 15k seats, may not be necessary if SVG rendering is efficient

### 4. **State Management**
- Keep selection state in a single source of truth (Context or custom hook)
- Use `useReducer` instead of `useState` for complex selection logic
- Minimize prop drilling - use Context for selection state

### 5. **Event Handling**
- Debounce rapid selection events if needed
- Use event delegation at SVG level for click events (attach to `<svg>` not each seat)
- For keyboard navigation, maintain a focus index rather than tabIndex on all seats

### 6. **Rendering Strategy**
- Batch seat updates using `React.startTransition` for non-urgent updates
- Use CSS for hover/active states instead of React state when possible
- Consider Canvas API as alternative if SVG performance is insufficient (more complex)

## Selection State & localStorage Persistence

### Selection State Management (`hooks/useSeatSelection.ts`)

```typescript
// Use useReducer for complex state logic
const selectionReducer = (state: SelectionState, action: SelectionAction) => {
  switch (action.type) {
    case 'SELECT_SEAT':
      if (state.selectedSeats.length >= state.maxSelections) return state;
      if (state.selectedSeats.some(s => s.seatId === action.seat.id)) return state;
      // Add seat, recalculate subtotal
    case 'DESELECT_SEAT':
      // Remove seat, recalculate subtotal
    case 'CLEAR_SELECTION':
      // Reset to empty
    case 'LOAD_SELECTION':
      // Load from localStorage
  }
};

export const useSeatSelection = () => {
  const [state, dispatch] = useReducer(selectionReducer, initialState);
  // Sync with localStorage
  // Return state + actions
};
```

### localStorage Strategy (`hooks/useLocalStorage.ts`)

```typescript
// Generic hook for localStorage sync
export const useLocalStorage = <T>(key: string, initialValue: T) => {
  // Load on mount
  // Save on change with debouncing
  // Handle SSR/hydration safely
};
```

### Persistence Approach

1. **Storage Key**: `'event-seating-selection'` or `'event-seating-selection-{venueId}'`
2. **Data Format**: Store minimal data (seat IDs + metadata)
3. **Sync Strategy**:
   - Load on mount (in `useSeatSelection`)
   - Save on every selection change (debounced by 300ms)
   - Clear on venue change or explicit clear action
4. **Error Handling**: Gracefully handle localStorage quota exceeded, disabled, etc.
5. **Validation**: Validate stored data matches current venue structure on load

### Implementation Pattern

```typescript
// In useSeatSelection.ts
useEffect(() => {
  // Load from localStorage on mount
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      dispatch({ type: 'LOAD_SELECTION', payload: parsed });
    } catch (e) {
      console.warn('Failed to load selection from localStorage', e);
    }
  }
}, []);

useEffect(() => {
  // Save to localStorage on change (debounced)
  const timeoutId = setTimeout(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.selectedSeats));
  }, 300);
  return () => clearTimeout(timeoutId);
}, [state.selectedSeats]);
```

## Accessibility Considerations

1. **Keyboard Navigation**:
   - Use arrow keys to navigate between seats
   - Enter/Space to select
   - Tab to move between major UI sections
   - Escape to deselect/close details

2. **ARIA Attributes**:
   - `aria-label` on each seat: "Section {section}, Row {row}, Seat {seat}, {price}, {status}"
   - `role="button"` on interactive seats
   - `aria-selected` for selected seats
   - `aria-disabled` for unavailable seats
   - `aria-live` region for selection summary updates

3. **Focus Management**:
   - Visible focus outline (CSS: `outline: 2px solid`)
   - Focus trap in selection summary modal (if used)
   - Focus restoration after interactions

4. **Screen Reader Support**:
   - Announce seat details on selection
   - Announce selection count changes
   - Provide skip links for main content

## Mobile Considerations

1. **Touch Interactions**:
   - Larger hit targets (minimum 44x44px)
   - Touch-friendly selection summary
   - Swipe gestures for navigation (optional)

2. **Responsive Layout**:
   - Seat details panel stacks on mobile
   - Selection summary becomes bottom sheet/modal
   - SVG scales appropriately

3. **Performance**:
   - Reduce animation complexity on mobile
   - Consider lower detail rendering on smaller screens

## Additional Recommendations

1. **Error Boundaries**: Wrap main components in error boundaries
2. **Loading States**: Show loading spinner while venue.json loads
3. **Error Handling**: Handle malformed venue.json gracefully
4. **Testing**: Unit tests for selection logic, integration tests for interactions
5. **Code Splitting**: Lazy load heavy components if bundle size is a concern

