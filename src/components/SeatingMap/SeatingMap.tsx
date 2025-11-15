import React, { useMemo } from 'react';
import type { Venue, SeatWithInfo } from '../../types';
import { SeatGroup } from './SeatGroup';
import { flattenVenueSeats } from '../../utils/seatUtils';
import { PRICE_TIERS } from '../../utils/constants';

interface SeatingMapProps {
  venue: Venue;
  isSelected: (seatId: string) => boolean;
  onSeatClick: (seat: SeatWithInfo) => void;
  onSeatFocus: (seat: SeatWithInfo) => void;
  seatRef?: (seatId: string, element: HTMLElement | null) => void;
}

export const SeatingMap: React.FC<SeatingMapProps> = ({
  venue,
  isSelected,
  onSeatClick,
  onSeatFocus,
  seatRef,
}) => {
  // Enrich seats with price information
  const enrichedSections = useMemo(() => {
    return venue.sections.map((section) => ({
      ...section,
      rows: section.rows.map((row) => ({
        ...row,
        seats: row.seats.map((seat) => ({
          ...seat,
          sectionId: section.id,
          sectionLabel: section.label,
          rowIndex: row.index,
          price: PRICE_TIERS[seat.priceTier] || 0,
        })),
      })),
    }));
  }, [venue]);

  return (
    <svg
      width={venue.map.width}
      height={venue.map.height}
      viewBox={`0 0 ${venue.map.width} ${venue.map.height}`}
      style={{
        border: '1px solid #e5e7eb',
        backgroundColor: '#f9fafb',
        maxWidth: '100%',
        height: 'auto',
      }}
      aria-label={`Seating map for ${venue.name}`}
      role="img"
    >
      {enrichedSections.map((section) => (
        <SeatGroup
          key={section.id}
          section={section}
          isSelected={isSelected}
          onClick={onSeatClick}
          onFocus={onSeatFocus}
          seatRef={seatRef}
        />
      ))}
    </svg>
  );
};

