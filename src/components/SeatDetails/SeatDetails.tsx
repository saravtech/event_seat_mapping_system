import React from 'react';
import type { Seat, Section, Row, SeatStatus } from '../../types';
import { PRICE_BY_TIER } from '../../utils/constants';

interface FocusedSeatDetails {
  section: Section;
  row: Row;
  seat: Seat;
  priceTier: number;
  status: SeatStatus;
}

interface SeatDetailsProps {
  seat: FocusedSeatDetails | null;
}

export const SeatDetails: React.FC<SeatDetailsProps> = ({ seat }) => {
  if (!seat) {
    return (
      <div
        className="seat-details"
        style={{
          padding: '1rem',
          backgroundColor: 'var(--bg-tertiary)',
          borderRadius: '0.5rem',
          minHeight: '120px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--text-tertiary)',
        }}
        aria-live="polite"
      >
        Click on a seat to view details
      </div>
    );
  }

  const statusLabels: Record<SeatStatus, string> = {
    available: 'Available',
    reserved: 'Reserved',
    sold: 'Sold',
    held: 'Held',
  };

  const price = PRICE_BY_TIER[seat.priceTier] || 0;

  return (
    <div
      className="seat-details"
      style={{
        padding: '1rem',
        backgroundColor: 'var(--bg-secondary)',
        borderRadius: '0.5rem',
        border: '1px solid var(--border-color)',
        boxShadow: '0 1px 3px var(--shadow)',
      }}
      aria-live="polite"
      aria-label={`Seat details: ${seat.section.label}, Row ${seat.row.index}, Seat ${seat.seat.col}`}
    >
      <h3
        style={{
          margin: '0 0 0.75rem 0',
          fontSize: '1.125rem',
          fontWeight: 600,
          color: 'var(--text-primary)',
        }}
      >
        Seat Details
      </h3>
      <dl
        style={{
          margin: 0,
          display: 'grid',
          gridTemplateColumns: 'auto 1fr',
          gap: '0.5rem 1rem',
        }}
      >
        <dt style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>Section:</dt>
        <dd style={{ margin: 0, color: 'var(--text-primary)' }}>{seat.section.label}</dd>

        <dt style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>Row:</dt>
        <dd style={{ margin: 0, color: 'var(--text-primary)' }}>{seat.row.index}</dd>

        <dt style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>Seat:</dt>
        <dd style={{ margin: 0, color: 'var(--text-primary)' }}>{seat.seat.col}</dd>

        <dt style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>Price:</dt>
        <dd style={{ margin: 0, color: 'var(--text-primary)', fontWeight: 600 }}>
          ${price.toFixed(2)}
        </dd>

        <dt style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>Price Tier:</dt>
        <dd style={{ margin: 0, color: 'var(--text-primary)' }}>{seat.priceTier}</dd>

        <dt style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>Status:</dt>
        <dd style={{ margin: 0, color: 'var(--text-primary)' }}>
          {statusLabels[seat.status] || seat.status}
        </dd>
      </dl>
    </div>
  );
};
