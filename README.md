# Event Seating Map

An interactive event seating map built with React 18 + TypeScript, designed to handle up to 15,000 seats with smooth 60fps performance. The application provides an intuitive interface for selecting seats in large venues, with real-time price calculations, persistent selection storage, and full accessibility support.

**Key Features:**
- Interactive seat selection (click or keyboard) with up to 8 seats maximum
- Real-time subtotal calculation and selection summary
- Persistent storage via localStorage with automatic validation
- Fully responsive design (desktop, tablet, mobile)
- Comprehensive accessibility (keyboard navigation, ARIA labels, screen reader support)

## Architecture Decisions

**SVG Rendering:** Native SVG elements (`<circle>`, `<g>`) are used instead of DOM elements for optimal performance with thousands of seats. The SVG uses `viewBox` for responsive scaling without re-rendering.

**State Management:** Selection state is managed in `App.tsx` using `useState` with a simple `string[]` array of selected seat IDs. This keeps the state structure flat and performant, with derived data computed via `useMemo`.

**Memoization Strategy:** Each `Seat` component is wrapped with `React.memo` and a custom comparison function that only checks relevant props (id, status, position, selection state). This prevents unnecessary re-renders when unrelated seats change.

**localStorage Persistence:** Selections are saved to localStorage with validation on load. Invalid or non-existent seat IDs are filtered out, ensuring data integrity even if the venue structure changes.

**Type Safety:** Strict TypeScript mode with runtime validation via type guards in `useVenue` hook ensures type safety even when loading external JSON data.

## Performance Considerations

For handling ~15,000 seats efficiently:
- **React.memo** on Seat components with custom comparison prevents cascade re-renders
- **Set-based lookups** (`O(1)`) for selection state checks instead of array searches
- **useMemo/useCallback** for expensive computations and stable callback references
- **SVG native rendering** leverages browser-optimized graphics instead of React reconciliation
- **Event delegation** at the SVG level minimizes event handler overhead
- **No virtualization needed** - SVG rendering handles large datasets efficiently

## Accessibility Decisions

- **Keyboard Navigation:** All interactive seats have `tabIndex={0}` and support Tab/Shift+Tab navigation. Enter/Space toggles selection.
- **ARIA Attributes:** Comprehensive `aria-label` includes section, row, seat ID, status, price tier, and price. `role="button"`, `aria-selected`, and `aria-disabled` provide semantic meaning.
- **Focus Management:** Visible focus rings (double-ring design) with high-contrast mode support. Focus automatically updates the seat details panel.
- **Screen Reader Support:** `aria-live` regions announce selection changes, subtotal updates, and warning messages appropriately (`polite` for updates, `assertive` for warnings).
- **Touch Targets:** Minimum 44x44px touch targets on mobile devices for accessible interaction.

## Getting Started

```bash
pnpm install
pnpm dev
```

The app will be available at `http://localhost:5173`. Load venue data from `public/venue.json` (see example structure in the file).

## Completed Stretch Goals

- ✅ **Pan and zoom controls** - Custom MapContainer with mouse wheel zoom, drag-to-pan, and zoom control buttons
- ✅ **Dark-mode toggle** - Full dark mode implementation with WCAG 2.1 AA compliant contrast ratios, system preference detection, and localStorage persistence
- ✅ **Heat-map toggle** - Toggle between status-based colors and price-tier-based heat map visualization
- ✅ **Find N adjacent seats** - Helper tool to automatically find and select N adjacent available seats
- ✅ **WebSocket live updates** - Mock WebSocket service for live seat status updates with automatic deselection of unavailable seats
- ✅ **E2E tests** - Comprehensive Playwright test suite covering core functionality, accessibility, and responsive design

## Testing

### End-to-End Tests

Run E2E tests with Playwright:

```bash
# Run all tests
pnpm test:e2e

# Run tests in UI mode (interactive)
pnpm test:e2e:ui

# Run tests in headed mode (see browser)
pnpm test:e2e:headed
```

The test suite covers:
- Venue loading and seat rendering
- Seat selection (click and keyboard)
- Selection limits and warnings
- localStorage persistence
- Keyboard navigation
- Heat map toggle
- Dark mode toggle
- Find adjacent seats helper
- Responsive layout

## TODO / Future Improvements

- [ ] Viewport-based virtualization for extremely large venues (20k+ seats)
- [ ] Real WebSocket server integration (currently using mock service)
- [ ] Seat grouping/selection by row or section
- [ ] Integration with backend API for real-time seat availability
- [ ] Advanced filtering (by price tier, section, availability)
- [ ] Export selection as PDF or shareable link
- [ ] Animation transitions for seat state changes
- [ ] Multi-venue support with venue switching
- [ ] Analytics tracking for user interaction patterns
