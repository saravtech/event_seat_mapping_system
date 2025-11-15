import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { useVenue } from './hooks/useVenue';
import { useTheme } from './hooks/useTheme';
import { useWebSocketUpdates } from './hooks/useWebSocketUpdates';
import { SeatingMap } from './components/SeatingMap.tsx';
import { MapContainer } from './components/MapContainer';
import { SeatDetails } from './components/SeatDetails';
import { SelectionSummary } from './components/SelectionSummary';
import { PRICE_BY_TIER, MAX_SELECTIONS, SELECTED_SEATS_STORAGE_KEY } from './utils/constants';
import { findAnyAdjacentSeats } from './utils/seatFinder';
import type { Seat, Section, Row, Venue, SeatStatus } from './types';

interface FocusedSeatDetails {
  section: Section;
  row: Row;
  seat: Seat;
  priceTier: number;
  status: Seat['status'];
}

function App() {
  const { venue, isLoading, error } = useVenue();
  const { theme, toggleTheme } = useTheme();
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [focusedSeatDetails, setFocusedSeatDetails] = useState<FocusedSeatDetails | null>(null);
  const [maxSelectionWarning, setMaxSelectionWarning] = useState<string | null>(null);
  const [heatMapMode, setHeatMapMode] = useState<boolean>(false);
  const [adjacentSeatsCount, setAdjacentSeatsCount] = useState<number>(2);
  
  // Track seat status overrides from WebSocket updates
  // This allows us to update seat statuses without modifying the original venue data
  const [seatStatusOverrides, setSeatStatusOverrides] = useState<Map<string, SeatStatus>>(new Map());
  
  // Track if we've loaded from localStorage to prevent overwriting on initial render
  const hasLoadedFromStorage = useRef(false);

  // Handle WebSocket seat status updates
  const handleSeatStatusUpdate = useCallback((seatId: string, newStatus: SeatStatus) => {
    if (!venue) return;

    // Update seat status override map
    setSeatStatusOverrides((prev) => {
      const next = new Map(prev);
      next.set(seatId, newStatus);
      return next;
    });
    
    // If the updated seat was selected and is no longer available, deselect it
    if (selectedSeatIds.includes(seatId) && newStatus !== 'available') {
      setSelectedSeatIds((prev) => prev.filter((id) => id !== seatId));
      setMaxSelectionWarning(`Seat ${seatId} is no longer available and was removed from your selection`);
      setTimeout(() => setMaxSelectionWarning(null), 5000);
    }
  }, [venue, selectedSeatIds]);

  // Create a venue with updated seat statuses from WebSocket
  const venueWithUpdates = useMemo(() => {
    if (!venue || seatStatusOverrides.size === 0) return venue;

    // Create a deep copy and update seat statuses
    return {
      ...venue,
      sections: venue.sections.map((section) => ({
        ...section,
        rows: section.rows.map((row) => ({
          ...row,
          seats: row.seats.map((seat) => {
            const override = seatStatusOverrides.get(seat.id);
            return override ? { ...seat, status: override } : seat;
          }),
        })),
      })),
    };
  }, [venue, seatStatusOverrides]);

  // Helper to get all valid seat IDs from venue
  const getAllValidSeatIds = useCallback((venueData: Venue): Set<string> => {
    const validIds = new Set<string>();
    for (const section of venueData.sections) {
      for (const row of section.rows) {
        for (const seat of row.seats) {
          validIds.add(seat.id);
        }
      }
    }
    return validIds;
  }, []);

  // Helper to get seat details from venue structure
  const getSeatDetails = useCallback(
    (seatId: string): { seat: Seat; section: Section; row: Row } | null => {
      const venueToUse = venueWithUpdates || venue;
      if (!venueToUse) return null;

      for (const section of venueToUse.sections) {
        for (const row of section.rows) {
          const seat = row.seats.find((s) => s.id === seatId);
          if (seat) {
            return { seat, section, row };
          }
        }
      }
      return null;
    },
    [venue, venueWithUpdates]
  );

  // Load selected seat IDs from localStorage on initial venue load
  useEffect(() => {
    if (!venue || hasLoadedFromStorage.current) return;

    try {
      const stored = localStorage.getItem(SELECTED_SEATS_STORAGE_KEY);
      if (stored) {
        // Parse and validate the stored data
        const parsed: unknown = JSON.parse(stored);
        
        // Validate it's an array of strings
        if (Array.isArray(parsed) && parsed.every((item) => typeof item === 'string')) {
          const validSeatIds = getAllValidSeatIds(venue);
          
          // Filter to only include IDs that exist in the current venue
          const validStoredIds = (parsed as string[]).filter((id) => validSeatIds.has(id));
          
          // Only set if we have valid IDs (prevents unnecessary state updates)
          if (validStoredIds.length > 0) {
            setSelectedSeatIds(validStoredIds);
            
            // Restore focused seat details for the first selected seat
            const firstSeatId = validStoredIds[0];
            const details = getSeatDetails(firstSeatId);
            if (details) {
              setFocusedSeatDetails({
                section: details.section,
                row: details.row,
                seat: details.seat,
                priceTier: details.seat.priceTier,
                status: details.seat.status,
              });
            }
          }
        } else {
          // Malformed data - clear it
          console.warn('Invalid localStorage data format for selectedSeatIds, clearing...');
          localStorage.removeItem(SELECTED_SEATS_STORAGE_KEY);
        }
      }
    } catch (err) {
      // Handle JSON parse errors or localStorage access errors
      console.warn('Failed to load selected seats from localStorage:', err);
      try {
        // Try to clear potentially corrupted data
        localStorage.removeItem(SELECTED_SEATS_STORAGE_KEY);
      } catch {
        // Ignore errors when clearing
      }
    } finally {
      hasLoadedFromStorage.current = true;
    }
  }, [venue, getAllValidSeatIds, getSeatDetails]);

  // Save selected seat IDs to localStorage whenever they change
  useEffect(() => {
    // Skip saving on initial load (before we've loaded from storage)
    if (!hasLoadedFromStorage.current) return;

    try {
      if (selectedSeatIds.length > 0) {
        localStorage.setItem(SELECTED_SEATS_STORAGE_KEY, JSON.stringify(selectedSeatIds));
      } else {
        // Remove the key if no seats are selected (cleanup)
        localStorage.removeItem(SELECTED_SEATS_STORAGE_KEY);
      }
    } catch (err) {
      // Handle localStorage quota exceeded or disabled
      console.warn('Failed to save selected seats to localStorage:', err);
      // Don't throw - allow the app to continue functioning
    }
  }, [selectedSeatIds]);

  // Handle seat toggle
  const handleToggleSeat = useCallback(
    (seat: Seat, _section: Section, _row: Row) => {
      // Only allow selection of available seats
      if (seat.status !== 'available') {
        return;
      }

      setSelectedSeatIds((prev) => {
        const isSelected = prev.includes(seat.id);

        if (isSelected) {
          // Deselect
          setMaxSelectionWarning(null);
          // Clear focused seat details if the deselected seat was the focused one
          setFocusedSeatDetails((current) => {
            if (current && current.seat.id === seat.id) {
              return null;
            }
            return current;
          });
          return prev.filter((id) => id !== seat.id);
        } else {
          // Try to select - check limit before adding
          if (prev.length >= MAX_SELECTIONS) {
            // Show warning message
            setMaxSelectionWarning(`You can select up to ${MAX_SELECTIONS} seats`);
            // Clear warning after 3 seconds
            setTimeout(() => setMaxSelectionWarning(null), 3000);
            return prev; // Don't add the seat
          }

          setMaxSelectionWarning(null);
          return [...prev, seat.id];
        }
      });
    },
    []
  );

  // Handle seat focus
  const handleFocusSeat = useCallback((seat: Seat, _section: Section, _row: Row) => {
    // Find the actual section and row for this seat
    const details = getSeatDetails(seat.id);
    if (details) {
      setFocusedSeatDetails({
        section: details.section,
        row: details.row,
        seat: details.seat,
        priceTier: details.seat.priceTier,
        status: details.seat.status,
      });
    }
  }, [getSeatDetails]);

  // Calculate subtotal from selected seats
  const subtotal = useMemo(() => {
    return selectedSeatIds.reduce((total, seatId) => {
      const details = getSeatDetails(seatId);
      if (details) {
        const price = PRICE_BY_TIER[details.seat.priceTier] || 0;
        return total + price;
      }
      return total;
    }, 0);
  }, [selectedSeatIds, getSeatDetails]);

  // Get selected seats with full details for SelectionSummary
  const selectedSeatsWithDetails = useMemo(() => {
    return selectedSeatIds
      .map((seatId) => {
        const details = getSeatDetails(seatId);
        if (!details) return null;

        return {
          seatId: details.seat.id,
          sectionLabel: details.section.label,
          rowIndex: details.row.index,
          seatCol: details.seat.col,
          price: PRICE_BY_TIER[details.seat.priceTier] || 0,
        };
      })
      .filter((seat): seat is NonNullable<typeof seat> => seat !== null);
  }, [selectedSeatIds, getSeatDetails]);

  // Handle remove seat from selection
  const handleRemoveSeat = useCallback((seatId: string) => {
    setSelectedSeatIds((prev) => prev.filter((id) => id !== seatId));
    setMaxSelectionWarning(null);
    // Clear focused seat details if the removed seat was the focused one
    setFocusedSeatDetails((prev) => {
      if (prev && prev.seat.id === seatId) {
        return null;
      }
      return prev;
    });
  }, []);

  // Handle clear all selections
  const handleClearSelection = useCallback(() => {
    setSelectedSeatIds([]);
    setMaxSelectionWarning(null);
    setFocusedSeatDetails(null);
  }, []);

  // Handle find adjacent seats
  const handleFindAdjacentSeats = useCallback(() => {
    const venueToUse = venueWithUpdates || venue;
    if (!venueToUse) return;

    const count = Math.min(adjacentSeatsCount, MAX_SELECTIONS);
    const foundSeats = findAnyAdjacentSeats(venueToUse, count);

    if (foundSeats.length === count) {
      setSelectedSeatIds(foundSeats);
      setMaxSelectionWarning(null);
      
      // Focus on the first found seat
      const firstSeatId = foundSeats[0];
      const details = getSeatDetails(firstSeatId);
      if (details) {
        setFocusedSeatDetails({
          section: details.section,
          row: details.row,
          seat: details.seat,
          priceTier: details.seat.priceTier,
          status: details.seat.status,
        });
      }
    } else {
      setMaxSelectionWarning(`Could not find ${count} adjacent available seats`);
      setTimeout(() => setMaxSelectionWarning(null), 3000);
    }
  }, [venue, venueWithUpdates, adjacentSeatsCount, getSeatDetails]);

  // Enable WebSocket updates (can be toggled)
  const [websocketEnabled, setWebsocketEnabled] = useState<boolean>(false);
  useWebSocketUpdates({
    venue,
    onSeatStatusUpdate: handleSeatStatusUpdate,
    enabled: websocketEnabled,
  });

  // Calculate available seat count (must be before early returns)
  const totalSeats = useMemo(() => {
    const venueToUse = venueWithUpdates || venue;
    if (!venueToUse) return 0;
    return venueToUse.sections.reduce(
      (total, section) =>
        total +
        section.rows.reduce(
          (rowTotal, row) => rowTotal + row.seats.filter(seat => seat.status === 'available').length,
          0
        ),
      0
    );
  }, [venue, venueWithUpdates]);

  // Loading state
  if (isLoading) {
    return (
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '100vh',
          fontSize: '1.125rem',
          color: '#6b7280',
        }}
      >
        Loading venue data...
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '100vh',
          padding: '2rem',
        }}
      >
        <h1 style={{ color: '#dc2626', marginBottom: '1rem' }}>Error</h1>
        <p style={{ color: '#6b7280' }}>{error}</p>
        <p style={{ color: '#6b7280', fontSize: '0.875rem', marginTop: '0.5rem' }}>
          Please ensure venue.json exists in the public folder and has a valid structure.
        </p>
      </div>
    );
  }

  // Success state - venue loaded
  if (!venue) {
    return (
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '100vh',
          color: '#6b7280',
        }}
      >
        No venue data available
      </div>
    );
  }

  return (
    <div className="app-container">
      <div className="main-layout">
        {/* Left side - Map area */}
        <div className="map-area">
          {/* Header */}
          <div className="map-header">
            <div>
              <h1 className="venue-name">{venue.name}</h1>
              <p className="venue-info">
                {totalSeats.toLocaleString()} seats available • Select up to {MAX_SELECTIONS} seats
              </p>
            </div>
            <div className="map-header-right">
              <div className="map-instructions">
                <p>Click or tap seats to select • Use mouse wheel or pinch to zoom • Drag to pan</p>
              </div>
              <div className="map-controls-header">
                <button
                  onClick={() => setHeatMapMode(!heatMapMode)}
                  className="heatmap-toggle"
                  aria-label={heatMapMode ? 'Disable heat map' : 'Enable heat map'}
                  aria-pressed={heatMapMode}
                  type="button"
                  title={heatMapMode ? 'Show by status' : 'Show by price tier'}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                  </svg>
                </button>
                <button
                  onClick={() => setWebsocketEnabled(!websocketEnabled)}
                  className="websocket-toggle"
                  aria-label={websocketEnabled ? 'Disable live updates' : 'Enable live updates'}
                  aria-pressed={websocketEnabled}
                  type="button"
                  title={websocketEnabled ? 'Disable live seat updates' : 'Enable live seat updates'}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 6v6l4 2" />
                  </svg>
                </button>
                <button
                  onClick={toggleTheme}
                  className="theme-toggle"
                  aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
                  type="button"
                >
                  {theme === 'light' ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                    </svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="5" />
                      <line x1="12" y1="1" x2="12" y2="3" />
                      <line x1="12" y1="21" x2="12" y2="23" />
                      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                      <line x1="1" y1="12" x2="3" y2="12" />
                      <line x1="21" y1="12" x2="23" y2="12" />
                      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Max selection warning */}
          {maxSelectionWarning && (
            <div className="warning-message" role="alert" aria-live="assertive">
              {maxSelectionWarning}
            </div>
          )}

          {/* Find Adjacent Seats Helper */}
          <div className="find-adjacent-seats">
            <label htmlFor="adjacent-count" className="find-adjacent-label">
              Find adjacent seats:
            </label>
            <div className="find-adjacent-controls">
              <input
                id="adjacent-count"
                type="number"
                min="1"
                max={MAX_SELECTIONS}
                value={adjacentSeatsCount}
                onChange={(e) => {
                  const value = parseInt(e.target.value, 10);
                  if (!isNaN(value) && value >= 1 && value <= MAX_SELECTIONS) {
                    setAdjacentSeatsCount(value);
                  }
                }}
                className="find-adjacent-input"
                aria-label="Number of adjacent seats to find"
              />
              <button
                onClick={handleFindAdjacentSeats}
                className="find-adjacent-button"
                type="button"
                disabled={!venue || isLoading}
                aria-label={`Find ${adjacentSeatsCount} adjacent available seats`}
              >
                Find
              </button>
            </div>
          </div>

          {/* Map container with zoom/pan */}
          <div className="seating-map-container">
            <MapContainer venue={venueWithUpdates || venue}>
              <SeatingMap
                venue={venueWithUpdates || venue}
                selectedSeatIds={selectedSeatIds}
                onToggleSeat={handleToggleSeat}
                onFocusSeat={handleFocusSeat}
                heatMapMode={heatMapMode}
              />
            </MapContainer>
          </div>
        </div>

        {/* Right side - Details and Summary */}
        <div className="sidebar-container">
          <SeatDetails seat={focusedSeatDetails} />
          <SelectionSummary
            selectedSeats={selectedSeatsWithDetails}
            subtotal={subtotal}
            maxSelections={MAX_SELECTIONS}
            onRemove={handleRemoveSeat}
            onClear={handleClearSelection}
          />
        </div>
      </div>

      {/* Accessibility: Screen reader announcements */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        style={{
          position: 'absolute',
          left: '-10000px',
          width: '1px',
          height: '1px',
          overflow: 'hidden',
        }}
      >
        {selectedSeatIds.length > 0 &&
          `${selectedSeatIds.length} seat${selectedSeatIds.length !== 1 ? 's' : ''} selected`}
      </div>
    </div>
  );
}

export default App;
