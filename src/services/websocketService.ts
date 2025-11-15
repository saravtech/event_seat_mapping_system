import type { Seat, SeatStatus } from '../types';

export interface SeatStatusUpdate {
  seatId: string;
  status: SeatStatus;
  timestamp: number;
}

type SeatUpdateCallback = (updates: SeatStatusUpdate[]) => void;

/**
 * Mock WebSocket service for live seat status updates
 * In production, this would connect to a real WebSocket server
 */
class WebSocketService {
  private ws: WebSocket | null = null;
  private callbacks: Set<SeatUpdateCallback> = new Set();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private isConnecting = false;
  private mockInterval: number | null = null;

  /**
   * Connect to WebSocket server (or start mock service)
   */
  connect(venueId: string): void {
    if (this.isConnecting || this.ws?.readyState === WebSocket.OPEN) {
      return;
    }

    this.isConnecting = true;

    // In production, use real WebSocket:
    // const wsUrl = `wss://api.example.com/venues/${venueId}/seats`;
    // this.ws = new WebSocket(wsUrl);

    // For demo: Use mock WebSocket that simulates updates
    this.startMockService(venueId);
  }

  /**
   * Start mock WebSocket service that simulates live updates
   */
  private startMockService(venueId: string): void {
    // Simulate WebSocket connection
    setTimeout(() => {
      this.isConnecting = false;
      // In a real implementation, we'd set this.ws and handle events
      // For now, we'll use a mock interval to simulate updates
    }, 500);

    // Simulate periodic seat status updates (every 3-5 seconds)
    this.mockInterval = window.setInterval(() => {
      this.simulateSeatUpdate(venueId);
    }, 3000 + Math.random() * 2000);
  }

  /**
   * Simulate a random seat status update
   * In production, this would be replaced with actual WebSocket message handling
   */
  private simulateSeatUpdate(venueId: string): void {
    // Only simulate if we have callbacks registered
    if (this.callbacks.size === 0) return;

    // Generate a mock update (in production, this comes from server)
    // Simulate realistic seat IDs from the venue
    const possibleSeatIds = [
      'A-1-01', 'A-1-02', 'A-1-03', 'A-1-04', 'A-1-05',
      'A-2-01', 'A-2-02', 'A-2-03', 'A-2-04', 'A-2-05',
    ];
    
    const randomSeatId = possibleSeatIds[Math.floor(Math.random() * possibleSeatIds.length)];
    const randomStatus: SeatStatusUpdate['status'] = 
      Math.random() > 0.7 ? 'sold' : 
      Math.random() > 0.5 ? 'reserved' : 'available';

    const mockUpdates: SeatStatusUpdate[] = [
      {
        seatId: randomSeatId,
        status: randomStatus,
        timestamp: Date.now(),
      },
    ];

    // Notify all subscribers
    this.callbacks.forEach((callback) => {
      callback(mockUpdates);
    });
  }

  /**
   * Subscribe to seat status updates
   */
  subscribe(callback: SeatUpdateCallback): () => void {
    this.callbacks.add(callback);

    // Return unsubscribe function
    return () => {
      this.callbacks.delete(callback);
    };
  }

  /**
   * Handle WebSocket message (for real WebSocket implementation)
   */
  private handleMessage(event: MessageEvent): void {
    try {
      const data = JSON.parse(event.data);
      if (Array.isArray(data.updates)) {
        const updates: SeatStatusUpdate[] = data.updates;
        this.callbacks.forEach((callback) => {
          callback(updates);
        });
      }
    } catch (error) {
      console.error('Failed to parse WebSocket message:', error);
    }
  }

  /**
   * Disconnect from WebSocket server
   */
  disconnect(): void {
    if (this.mockInterval !== null) {
      clearInterval(this.mockInterval);
      this.mockInterval = null;
    }

    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    this.callbacks.clear();
    this.isConnecting = false;
    this.reconnectAttempts = 0;
  }
}

// Singleton instance
export const websocketService = new WebSocketService();

