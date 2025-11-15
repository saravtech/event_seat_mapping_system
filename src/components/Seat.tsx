import React, { memo, useState } from 'react';
import type { Seat as SeatType, Section, Row } from '../types';
import { SEAT_RADIUS, SEAT_STROKE_WIDTH, PRICE_TIERS, HEATMAP_COLORS } from '../utils/constants';

interface SeatProps {
  seat: SeatType;
  section: Section;
  row: Row;
  selected: boolean;
  onToggle: () => void;
  onFocus: () => void;
  heatMapMode?: boolean;
}

/**
 * Color mapping for seat states
 * Clear, distinct colors for each status with good contrast
 */
const getSeatColors = (
  status: SeatType['status'],
  selected: boolean,
  priceTier: number,
  heatMapMode: boolean = false
) => {
  if (selected) {
    return {
      fill: '#2563eb', // vibrant blue for selected
      stroke: '#1e40af', // darker blue stroke for definition
      focusRing: '#60a5fa', // lighter blue for focus ring
    };
  }

  // Heat map mode: color by price tier (only for available seats)
  if (heatMapMode && status === 'available') {
    const heatColor = HEATMAP_COLORS[priceTier] || HEATMAP_COLORS[3];
    return {
      fill: heatColor.fill,
      stroke: heatColor.stroke,
      focusRing: heatColor.fill,
    };
  }

  // Normal mode: color by status
  switch (status) {
    case 'available':
      return {
        fill: '#22c55e', // bright green for available
        stroke: '#16a34a', // darker green stroke
        focusRing: '#4ade80', // lighter green for focus ring
      };
    case 'reserved':
      return {
        fill: '#eab308', // bright amber/yellow for reserved
        stroke: '#ca8a04', // darker amber stroke
        focusRing: '#facc15', // lighter amber for focus ring
      };
    case 'sold':
      return {
        fill: '#64748b', // muted gray-blue for sold
        stroke: '#475569', // darker gray stroke
        focusRing: '#94a3b8', // lighter gray for focus ring
      };
    case 'held':
      return {
        fill: '#f97316', // vibrant orange for held
        stroke: '#ea580c', // darker orange stroke
        focusRing: '#fb923c', // lighter orange for focus ring
      };
    default:
      return {
        fill: '#e2e8f0', // light gray default
        stroke: '#94a3b8',
        focusRing: '#cbd5e1',
      };
  }
};

/**
 * Seat component - Renders a single seat as an accessible SVG element
 * Memoized for performance with large seat counts (~15,000 seats)
 */
const SeatComponent: React.FC<SeatProps> = ({
  seat,
  section,
  row,
  selected,
  onToggle,
  onFocus,
  heatMapMode = false,
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const isAvailable = seat.status === 'available';
  const isInteractive = isAvailable || selected;

  const colors = getSeatColors(seat.status, selected, seat.priceTier, heatMapMode);
  const strokeWidth = selected ? SEAT_STROKE_WIDTH + 1.5 : SEAT_STROKE_WIDTH;
  const price = PRICE_TIERS[seat.priceTier] || 0;

  // Create comprehensive aria-label including all required information
  const statusLabels: Record<SeatType['status'], string> = {
    available: 'available',
    reserved: 'reserved',
    sold: 'sold',
    held: 'held',
  };

  const ariaLabel = `Section ${section.label}, Row ${row.index}, Seat ${seat.col}, Seat ID ${seat.id}, ${statusLabels[seat.status]}, Price tier ${seat.priceTier}, $${price.toFixed(2)}`;

  const handleClick = () => {
    if (isInteractive) {
      onToggle();
    }
  };

  const handleFocus = () => {
    setIsFocused(true);
    onFocus();
  };

  const handleBlur = () => {
    setIsFocused(false);
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (isInteractive) {
        onToggle();
      }
    }
  };

  // Focus ring radius (slightly larger than seat)
  const focusRingRadius = SEAT_RADIUS + 4;
  const focusRingStrokeWidth = 2.5;
  
  // Hover effect - slightly enlarge seat
  const hoverScale = isHovered && isInteractive ? 1.15 : 1;
  const hoverRadius = SEAT_RADIUS * hoverScale;
  
  // Ensure minimum touch target size on mobile devices
  const touchTargetSize = Math.max(SEAT_RADIUS * 2, 44);

  return (
    <g
      tabIndex={isInteractive ? 0 : -1}
      role="button"
      aria-label={ariaLabel}
      aria-selected={selected}
      aria-disabled={!isInteractive}
      onClick={handleClick}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onKeyDown={handleKeyDown}
      style={{
        cursor: isInteractive ? 'pointer' : 'not-allowed',
        outline: 'none',
        transition: 'transform 0.15s ease-out',
      }}
      className="seat"
    >
      {/* Tooltip - shows seat information on hover */}
      <title>
        {`Section ${section.label}, Row ${row.index}, Seat ${seat.col}\n`}
        {`Status: ${statusLabels[seat.status]}\n`}
        {`Price: $${price.toFixed(2)} (Tier ${seat.priceTier})`}
        {selected ? '\n✓ Selected' : ''}
      </title>

      {/* Invisible touch target for all seats - ensures hover works and 44x44px minimum for mobile */}
      <circle
        cx={seat.x}
        cy={seat.y}
        r={touchTargetSize / 2}
        fill="transparent"
        stroke="none"
        pointerEvents="all"
      />

      {/* Shadow filter for depth */}
      <defs>
        <filter id={`shadow-${seat.id}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="1.5" />
          <feOffset dx="0" dy="1" result="offsetblur" />
          <feComponentTransfer>
            <feFuncA type="linear" slope="0.3" />
          </feComponentTransfer>
          <feMerge>
            <feMergeNode />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Hover outline - visible when hovered */}
      {isHovered && isInteractive && (
        <circle
          cx={seat.x}
          cy={seat.y}
          r={hoverRadius + 2}
          fill="none"
          stroke={colors.stroke}
          strokeWidth={2}
          opacity={0.6}
          pointerEvents="none"
        />
      )}

      {/* Focus ring - visible when focused, with enhanced visibility */}
      {isFocused && (
        <>
          {/* Outer focus ring for better visibility */}
          <circle
            cx={seat.x}
            cy={seat.y}
            r={focusRingRadius + 3}
            fill="none"
            stroke="#3b82f6"
            strokeWidth={focusRingStrokeWidth + 1}
            opacity={0.3}
            pointerEvents="none"
          />
          {/* Inner focus ring with seat-specific color */}
          <circle
            cx={seat.x}
            cy={seat.y}
            r={focusRingRadius}
            fill="none"
            stroke={colors.focusRing}
            strokeWidth={focusRingStrokeWidth}
            strokeDasharray="5 3"
            opacity={1}
            pointerEvents="none"
          />
        </>
      )}

      {/* Main seat circle with shadow */}
      <circle
        cx={seat.x}
        cy={seat.y}
        r={hoverRadius}
        fill={colors.fill}
        stroke={colors.stroke}
        strokeWidth={strokeWidth}
        filter={isInteractive ? `url(#shadow-${seat.id})` : undefined}
        pointerEvents="none"
        style={{
          transition: 'r 0.15s ease-out, fill 0.3s ease-out, stroke 0.3s ease-out',
        }}
        className="seat-circle"
      />
    </g>
  );
};

// Memoize with custom comparison function for optimal performance
// Only re-render if seat properties, selection state, or section/row identifiers change
export const Seat = memo(SeatComponent, (prevProps, nextProps) => {
  return (
    prevProps.seat.id === nextProps.seat.id &&
    prevProps.seat.status === nextProps.seat.status &&
    prevProps.seat.x === nextProps.seat.x &&
    prevProps.seat.y === nextProps.seat.y &&
    prevProps.seat.priceTier === nextProps.seat.priceTier &&
    prevProps.selected === nextProps.selected &&
    prevProps.section.id === nextProps.section.id &&
    prevProps.row.index === nextProps.row.index &&
    prevProps.heatMapMode === nextProps.heatMapMode
  );
});

Seat.displayName = 'Seat';
