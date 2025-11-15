import React from 'react';
import { MAX_SELECTIONS } from '../../utils/constants';

export interface SelectedSeatSummary {
  seatId: string;
  sectionLabel: string;
  rowIndex: number;
  seatCol: number;
  price: number;
}

interface SelectionSummaryProps {
  selectedSeats: SelectedSeatSummary[];
  subtotal: number;
  maxSelections: number;
  onRemove: (seatId: string) => void;
  onClear: () => void;
}

export const SelectionSummary: React.FC<SelectionSummaryProps> = ({
  selectedSeats,
  subtotal,
  maxSelections,
  onRemove,
  onClear,
}) => {
  const remaining = maxSelections - selectedSeats.length;

  return (
    <div
      className="selection-summary"
      style={{
        padding: '1rem',
        backgroundColor: 'var(--bg-secondary)',
        borderRadius: '0.5rem',
        border: '1px solid var(--border-color)',
        boxShadow: '0 1px 3px var(--shadow)',
      }}
      aria-live="polite"
      aria-label="Selected seats summary"
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1rem',
        }}
      >
        <h3
          style={{
            margin: 0,
            fontSize: '1.125rem',
            fontWeight: 600,
            color: 'var(--text-primary)',
          }}
        >
          Selected Seats ({selectedSeats.length}/{maxSelections})
        </h3>
        {selectedSeats.length > 0 && (
          <button
            onClick={onClear}
            style={{
              padding: '0.25rem 0.75rem',
              fontSize: '0.875rem',
              color: '#dc2626',
              backgroundColor: 'transparent',
              border: '1px solid #dc2626',
              borderRadius: '0.375rem',
              cursor: 'pointer',
            }}
            aria-label="Clear all selections"
          >
            Clear All
          </button>
        )}
      </div>

      {selectedSeats.length === 0 ? (
        <p
          style={{
            margin: 0,
            color: 'var(--text-secondary)',
            fontSize: '0.875rem',
          }}
        >
          No seats selected
        </p>
      ) : (
        <>
          <ul
            style={{
              listStyle: 'none',
              padding: 0,
              margin: '0 0 1rem 0',
              maxHeight: '300px',
              overflowY: 'auto',
            }}
          >
            {selectedSeats.map((seat) => (
              <li
                key={seat.seatId}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.5rem',
                  marginBottom: '0.5rem',
                  backgroundColor: 'var(--bg-tertiary)',
                  borderRadius: '0.375rem',
                }}
              >
                <span style={{ fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                  {seat.sectionLabel} - Row {seat.rowIndex}, Seat {seat.seatCol}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                    ${seat.price.toFixed(2)}
                  </span>
                  <button
                    onClick={() => onRemove(seat.seatId)}
                    style={{
                      padding: '0.25rem 0.5rem',
                      fontSize: '0.75rem',
                      color: '#dc2626',
                      backgroundColor: 'transparent',
                      border: '1px solid #dc2626',
                      borderRadius: '0.25rem',
                      cursor: 'pointer',
                    }}
                    aria-label={`Remove ${seat.sectionLabel} Row ${seat.rowIndex} Seat ${seat.seatCol}`}
                  >
                    ×
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div
            style={{
              paddingTop: '1rem',
              borderTop: '1px solid var(--border-color)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '0.5rem',
              }}
            >
              <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Subtotal:</span>
              <span style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                ${subtotal.toFixed(2)}
              </span>
            </div>
            {remaining > 0 && (
              <p
                style={{
                  margin: 0,
                  fontSize: '0.75rem',
                  color: 'var(--text-secondary)',
                }}
              >
                {remaining} seat{remaining !== 1 ? 's' : ''} remaining
              </p>
            )}
            {remaining === 0 && (
              <p
                style={{
                  margin: 0,
                  fontSize: '0.75rem',
                  color: '#dc2626',
                }}
              >
                Maximum selections reached
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
};
