import { test, expect } from '@playwright/test';

test.describe('Event Seating Map', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should load venue data and display seats', async ({ page }) => {
    // Wait for venue to load
    await expect(page.getByRole('heading', { name: /Metropolis Arena/i })).toBeVisible();
    
    // Check that seats are rendered
    const svg = page.locator('svg.seating-map-svg');
    await expect(svg).toBeVisible();
    
    // Check that seats exist (circles with role="button")
    const seats = page.locator('g[role="button"]');
    await expect(seats.first()).toBeVisible();
  });

  test('should select a seat on click', async ({ page }) => {
    // Wait for venue to load
    await page.waitForSelector('svg.seating-map-svg');
    
    // Find an available seat and click it
    const availableSeat = page.locator('g[role="button"][aria-disabled="false"]').first();
    await availableSeat.click();
    
    // Check that selection summary shows 1 seat
    await expect(page.getByText(/Selected Seats \(1\/8\)/i)).toBeVisible();
  });

  test('should display seat details on click', async ({ page }) => {
    await page.waitForSelector('svg.seating-map-svg');
    
    // Click a seat
    const seat = page.locator('g[role="button"][aria-disabled="false"]').first();
    await seat.click();
    
    // Check that seat details are displayed
    await expect(page.getByText(/Seat Details/i)).toBeVisible();
    await expect(page.getByText(/Section:/i)).toBeVisible();
    await expect(page.getByText(/Row:/i)).toBeVisible();
  });

  test('should allow selecting up to 8 seats', async ({ page }) => {
    await page.waitForSelector('svg.seating-map-svg');
    
    // Select 8 seats
    const availableSeats = page.locator('g[role="button"][aria-disabled="false"]');
    const count = await availableSeats.count();
    const seatsToSelect = Math.min(8, count);
    
    for (let i = 0; i < seatsToSelect; i++) {
      await availableSeats.nth(i).click();
      await page.waitForTimeout(100); // Small delay between clicks
    }
    
    // Check that we have 8 seats selected
    await expect(page.getByText(/Selected Seats \(8\/8\)/i)).toBeVisible();
    
    // Try to select a 9th seat
    if (count > 8) {
      await availableSeats.nth(8).click();
      // Should show warning
      await expect(page.getByText(/You can select up to 8 seats/i)).toBeVisible();
    }
  });

  test('should persist selection in localStorage', async ({ page }) => {
    await page.waitForSelector('svg.seating-map-svg');
    
    // Select a seat
    const seat = page.locator('g[role="button"][aria-disabled="false"]').first();
    await seat.click();
    
    // Get the seat ID from aria-label
    const seatAriaLabel = await seat.getAttribute('aria-label');
    const seatIdMatch = seatAriaLabel?.match(/Seat ID (\S+)/);
    const seatId = seatIdMatch?.[1];
    
    expect(seatId).toBeTruthy();
    
    // Check localStorage
    const stored = await page.evaluate(() => {
      return localStorage.getItem('selectedSeatIds');
    });
    
    expect(stored).toBeTruthy();
    const parsed = JSON.parse(stored || '[]');
    expect(parsed).toContain(seatId);
  });

  test('should support keyboard navigation', async ({ page }) => {
    await page.waitForSelector('svg.seating-map-svg');
    
    // Focus first available seat
    const firstSeat = page.locator('g[role="button"][aria-disabled="false"]').first();
    await firstSeat.focus();
    
    // Press Enter to select
    await page.keyboard.press('Enter');
    
    // Check that seat is selected
    await expect(page.getByText(/Selected Seats \(1\/8\)/i)).toBeVisible();
    
    // Press Space on another seat
    const secondSeat = page.locator('g[role="button"][aria-disabled="false"]').nth(1);
    await secondSeat.focus();
    await page.keyboard.press('Space');
    
    // Should have 2 seats selected
    await expect(page.getByText(/Selected Seats \(2\/8\)/i)).toBeVisible();
  });

  test('should toggle heat map mode', async ({ page }) => {
    await page.waitForSelector('svg.seating-map-svg');
    
    // Find heat map toggle button
    const heatMapToggle = page.getByRole('button', { name: /Enable heat map/i });
    await heatMapToggle.click();
    
    // Button should now show "Disable heat map"
    await expect(page.getByRole('button', { name: /Disable heat map/i })).toBeVisible();
  });

  test('should toggle dark mode', async ({ page }) => {
    // Find theme toggle button
    const themeToggle = page.getByRole('button', { name: /Switch to dark mode/i });
    await themeToggle.click();
    
    // Check that dark mode is applied (data-theme attribute)
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-theme', 'dark');
    
    // Toggle back to light
    const lightToggle = page.getByRole('button', { name: /Switch to light mode/i });
    await lightToggle.click();
    await expect(html).toHaveAttribute('data-theme', 'light');
  });

  test('should find adjacent seats', async ({ page }) => {
    await page.waitForSelector('svg.seating-map-svg');
    
    // Find the "Find adjacent seats" input and button
    const findInput = page.getByLabel(/Number of adjacent seats to find/i);
    const findButton = page.getByRole('button', { name: /Find \d+ adjacent available seats/i });
    
    // Set count to 2
    await findInput.fill('2');
    await findButton.click();
    
    // Should have 2 seats selected
    await expect(page.getByText(/Selected Seats \(2\/8\)/i)).toBeVisible({ timeout: 5000 });
  });

  test('should be responsive on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    await page.waitForSelector('svg.seating-map-svg');
    
    // Check that layout is stacked (sidebar should be below map)
    const mainLayout = page.locator('.main-layout');
    const gridTemplateColumns = await mainLayout.evaluate((el) => {
      return window.getComputedStyle(el).gridTemplateColumns;
    });
    
    // On mobile, should be single column
    expect(gridTemplateColumns).toContain('1fr');
  });
});

