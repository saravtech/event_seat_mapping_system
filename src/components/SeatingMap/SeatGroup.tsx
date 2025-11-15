import React, { memo } from 'react';
import type { Section, SeatWithInfo } from '../../types';
import { Seat } from './Seat';
import { PRICE_TIERS } from '../../utils/constants';

interface SeatGroupProps {
  section: Section;
  isSelected: (seatId: string) => boolean;
  onClick: (seat: SeatWithInfo) => void;
  onFocus: (seat: SeatWithInfo) => void;
  seatRef?: (seatId: string, element: HTMLElement | null) => void;
}

const SeatGroupComponent: React.FC<SeatGroupProps> = ({
  section,
  isSelected,
  onClick,
  onFocus,
  seatRef,
}) => {
  // Flatten seats from this section
  const seats: SeatWithInfo[] = [];
  for (const row of section.rows) {
    for (const seat of row.seats) {
      seats.push({
        ...seat,
        sectionId: section.id,
        sectionLabel: section.label,
        rowIndex: row.index,
        price: PRICE_TIERS[seat.priceTier] || 0,
      });
    }
  }

  return (
    <g
      data-section-id={section.id}
      transform={`translate(${section.transform.x}, ${section.transform.y}) scale(${section.transform.scale})`}
    >
      {seats.map((seat) => (
        <Seat
          key={seat.id}
          seat={seat}
          isSelected={isSelected(seat.id)}
          onClick={onClick}
          onFocus={onFocus}
          seatRef={seatRef}
        />
      ))}
    </g>
  );
};

export const SeatGroup = memo(SeatGroupComponent);

SeatGroup.displayName = 'SeatGroup';

