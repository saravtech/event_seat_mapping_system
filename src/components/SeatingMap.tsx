import React, { useMemo, useCallback } from 'react';
import type { Venue, Seat, Section, Row } from '../types';
import { Seat as SeatComponent } from './Seat.tsx';

interface SeatingMapProps {
  venue: Venue;
  selectedSeatIds: Set<string> | string[];
  onToggleSeat: (seat: Seat, section: Section, row: Row) => void;
  onFocusSeat: (seat: Seat, section: Section, row: Row) => void;
  heatMapMode?: boolean;
}

/**
 * SeatingMap component - Renders an SVG map of all seats in the venue
 * Optimized for performance with ~15,000 seats
 */
export const SeatingMap: React.FC<SeatingMapProps> = ({
  venue,
  selectedSeatIds,
  onToggleSeat,
  onFocusSeat,
  heatMapMode = false,
}) => {
  // Convert selectedSeatIds to Set for O(1) lookup performance
  const selectedSet = useMemo(() => {
    return selectedSeatIds instanceof Set
      ? selectedSeatIds
      : new Set(selectedSeatIds);
  }, [selectedSeatIds]);

  // Memoize viewBox string to avoid recreation
  const viewBox = useMemo(
    () => `0 0 ${venue.map.width} ${venue.map.height}`,
    [venue.map.width, venue.map.height]
  );

  // Create stable callback handlers for each section/row/seat combination
  // This prevents creating new functions on every render
  const createSeatHandlers = useCallback(
    (seat: Seat, section: Section, row: Row) => {
      return {
        handleToggle: () => {
          onToggleSeat(seat, section, row);
        },
        handleFocus: () => {
          onFocusSeat(seat, section, row);
        },
      };
    },
    [onToggleSeat, onFocusSeat]
  );

  return (
    <svg
      viewBox={viewBox}
      width={venue.map.width}
      height={venue.map.height}
      className="seating-map-svg"
      aria-label={`Seating map for ${venue.name}. Use Tab to navigate between available seats, Enter or Space to select.`}
      role="application"
      aria-roledescription="Interactive seating map"
    >
      {venue.sections.map((section) => {
        const sectionTransform = section.transform;
        const transformString = `translate(${sectionTransform.x}, ${sectionTransform.y}) scale(${sectionTransform.scale})`;

        return (
          <g
            key={section.id}
            data-section-id={section.id}
            transform={transformString}
          >
            {section.rows.map((row) => {
              return (
                <g key={`${section.id}-row-${row.index}`} data-row-index={row.index}>
                  {row.seats.map((seat) => {
                    const isSelected = selectedSet.has(seat.id);
                    const handlers = createSeatHandlers(seat, section, row);

                    return (
                      <SeatComponent
                        key={seat.id}
                        seat={seat}
                        section={section}
                        row={row}
                        selected={isSelected}
                        onToggle={handlers.handleToggle}
                        onFocus={handlers.handleFocus}
                        heatMapMode={heatMapMode}
                      />
                    );
                  })}
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
};

