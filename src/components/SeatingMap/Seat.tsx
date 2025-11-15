import React, { memo } from 'react';
import type { SeatWithInfo } from '../../types';
import { SEAT_RADIUS, SEAT_STROKE_WIDTH } from '../../utils/constants';
import { getSeatLabel } from '../../utils/seatUtils';

interface SeatProps {
  seat: SeatWithInfo;
  isSelected: boolean;
  onClick: (seat: SeatWithInfo) => void;
  onFocus: (seat: SeatWithInfo) => void;
  seatRef?: (seatId: string, element: HTMLElement | null) => void;
}

const SeatComponent: React.FC<SeatProps> = ({
  seat,
  isSelected,
  onClick,
  onFocus,
  seatRef,
}) => {
  const isAvailable = seat.status === 'available';
  const isUnavailable = seat.status === 'reserved' || seat.status === 'sold' || seat.status === 'held';
  
  // Determine fill color based on state
  let fillColor = '#e5e7eb'; // default gray
  if (isSelected) {
    fillColor = '#3b82f6'; // blue for selected
  } else if (isUnavailable) {
    fillColor = '#9ca3af'; // gray for unavailable
  } else if (isAvailable) {
    fillColor = '#10b981'; // green for available
  }

  const strokeColor = isSelected ? '#1e40af' : '#6b7280';
  const strokeWidth = isSelected ? SEAT_STROKE_WIDTH + 1 : SEAT_STROKE_WIDTH;

  const handleClick = () => {
    if (isAvailable || isSelected) {
      onClick(seat);
    }
  };

  const handleFocus = () => {
    onFocus(seat);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick();
    }
  };

  const ariaLabel = getSeatLabel(seat);

  return (
    <circle
      ref={(el) => seatRef?.(seat.id, el)}
      cx={seat.x}
      cy={seat.y}
      r={SEAT_RADIUS}
      fill={fillColor}
      stroke={strokeColor}
      strokeWidth={strokeWidth}
      onClick={handleClick}
      onFocus={handleFocus}
      onKeyDown={handleKeyDown}
      tabIndex={isAvailable ? 0 : -1}
      role="button"
      aria-label={ariaLabel}
      aria-selected={isSelected}
      aria-disabled={isUnavailable}
      style={{
        cursor: isAvailable || isSelected ? 'pointer' : 'not-allowed',
      }}
      className="seat"
    />
  );
};

// Memoize with custom comparison
export const Seat = memo(SeatComponent, (prevProps, nextProps) => {
  return (
    prevProps.seat.id === nextProps.seat.id &&
    prevProps.seat.status === nextProps.seat.status &&
    prevProps.isSelected === nextProps.isSelected &&
    prevProps.seat.x === nextProps.seat.x &&
    prevProps.seat.y === nextProps.seat.y
  );
});

Seat.displayName = 'Seat';

