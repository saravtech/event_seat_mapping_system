import React, { useMemo, useState, useRef, useEffect } from 'react';
import type { Venue } from '../types';

interface MapContainerProps {
  venue: Venue;
  children: React.ReactNode;
}

/**
 * MapContainer - Wraps the seating map with zoom/pan functionality
 * Automatically centers and scales the map to fit the viewport
 */
export const MapContainer: React.FC<MapContainerProps> = ({ venue, children }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });

  // Calculate bounds of all seats to center the map
  const bounds = useMemo(() => {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let hasSeats = false;

    for (const section of venue.sections) {
      for (const row of section.rows) {
        for (const seat of row.seats) {
          hasSeats = true;
          minX = Math.min(minX, seat.x);
          maxX = Math.max(maxX, seat.x);
          minY = Math.min(minY, seat.y);
          maxY = Math.max(maxY, seat.y);
        }
      }
    }

    // If no seats, use full map dimensions
    if (!hasSeats) {
      return {
        minX: 0,
        maxX: venue.map.width,
        minY: 0,
        maxY: venue.map.height,
        width: venue.map.width,
        height: venue.map.height,
        centerX: venue.map.width / 2,
        centerY: venue.map.height / 2,
      };
    }

    // Add padding around seats
    const padding = 50;
    const width = Math.min(venue.map.width, maxX + padding) - Math.max(0, minX - padding);
    const height = Math.min(venue.map.height, maxY + padding) - Math.max(0, minY - padding);
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    return {
      minX: Math.max(0, minX - padding),
      maxX: Math.min(venue.map.width, maxX + padding),
      minY: Math.max(0, minY - padding),
      maxY: Math.min(venue.map.height, maxY + padding),
      width,
      height,
      centerX,
      centerY,
    };
  }, [venue]);

  // Calculate initial scale to fit seats in viewport
  useEffect(() => {
    if (!containerRef.current || bounds.width === 0 || bounds.height === 0) {
      // Set default values if container not ready
      setScale(1);
      setPosition({ x: 0, y: 0 });
      return;
    }

    // Use a small delay to ensure container has rendered
    const timeoutId = setTimeout(() => {
      if (!containerRef.current) return;
      
      const container = containerRef.current;
      const containerWidth = container.clientWidth || 800;
      const containerHeight = container.clientHeight || 600;

      // Calculate scale to fit seats with padding
      const padding = 60; // Padding around seats
      const availableWidth = containerWidth - padding * 2;
      const availableHeight = containerHeight - padding * 2;
      
      // Scale to fit the seat bounds (not the full SVG)
      const scaleX = availableWidth / bounds.width;
      const scaleY = availableHeight / bounds.height;
      const initialScale = Math.min(scaleX, scaleY, 1.5); // Cap at 1.5x

      setScale(initialScale);

      // Center the seat bounds area in the container
      // The transform origin is 'center center', so we need to account for that
      // We want the center of the seat bounds to appear at the center of the container
      const boundsCenterX = bounds.centerX;
      const boundsCenterY = bounds.centerY;
      
      // Since transform-origin is 'center center', the transform happens from the element's center
      // We need to position the bounds center at the container center
      const centerX = (containerWidth / 2) - (boundsCenterX * initialScale);
      const centerY = (containerHeight / 2) - (boundsCenterY * initialScale);
      setPosition({ x: centerX, y: centerY });
    }, 100); // Small delay to ensure container is rendered

    return () => clearTimeout(timeoutId);
  }, [bounds]);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    const newScale = Math.max(0.3, Math.min(4, scale * delta));
    setScale(newScale);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return; // Only left mouse button
    
    // Don't start dragging if clicking on an interactive element (seat, button, etc.)
    const target = e.target as HTMLElement;
    
    // Check if clicking on a button (zoom controls)
    if (target.closest('button') || target.tagName === 'BUTTON') {
      return;
    }
    
    // Check if clicking on a seat (SVG elements with role="button")
    // Seats are rendered as <g role="button"> elements
    const svgElement = target.closest('g[role="button"]') || 
                       (target.tagName === 'g' && target.getAttribute('role') === 'button') ||
                       (target.tagName === 'circle' && target.closest('g[role="button"]'));
    
    if (svgElement) {
      return; // Don't start dragging when clicking on a seat
    }
    
    // Only start dragging if clicking on empty space (the container background)
    setIsDragging(true);
    dragStart.current = { x: e.clientX - position.x, y: e.clientY - position.y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    e.preventDefault(); // Prevent text selection while dragging
    setPosition({
      x: e.clientX - dragStart.current.x,
      y: e.clientY - dragStart.current.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleZoomIn = () => {
    setScale((prev) => Math.min(4, prev * 1.2));
  };

  const handleZoomOut = () => {
    setScale((prev) => Math.max(0.3, prev * 0.8));
  };

  const handleReset = () => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;

    // Calculate scale to fit seats with padding
    const padding = 60; // Padding around seats
    const availableWidth = containerWidth - padding * 2;
    const availableHeight = containerHeight - padding * 2;
    
    // Scale to fit the seat bounds
    const scaleX = availableWidth / bounds.width;
    const scaleY = availableHeight / bounds.height;
    const initialScale = Math.min(scaleX, scaleY, 1.5); // Cap at 1.5x

    setScale(initialScale);
    
    // Center the seat bounds area in the container
    const boundsCenterX = bounds.centerX;
    const boundsCenterY = bounds.centerY;
    const centerX = (containerWidth / 2) - (boundsCenterX * initialScale);
    const centerY = (containerHeight / 2) - (boundsCenterY * initialScale);
    setPosition({ x: centerX, y: centerY });
  };

  return (
    <div
      ref={containerRef}
      className="map-container-wrapper"
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      style={{ cursor: isDragging ? 'grabbing' : 'default' }}
    >
      {/* Zoom controls */}
      <div className="map-controls">
        <button
          onClick={handleZoomIn}
          className="map-control-btn"
          aria-label="Zoom in"
          type="button"
        >
          +
        </button>
        <button
          onClick={handleZoomOut}
          className="map-control-btn"
          aria-label="Zoom out"
          type="button"
        >
          −
        </button>
        <button
          onClick={handleReset}
          className="map-control-btn"
          aria-label="Reset zoom"
          type="button"
        >
          ⌂
        </button>
      </div>

      {/* Map content with transform */}
      <div className="map-transform-content">
        <div
          style={{
            transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
            transformOrigin: '0 0',
            display: 'inline-block',
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

