// Simplified sunrise calculation
// In a production app, you'd use a library like suncalc or an API

export function calculateSunrise(lat: number, lng: number, date: Date = new Date()): Date {
  // Simplified calculation - in reality, you'd want a proper solar calculation
  const sunrise = new Date(date);
  sunrise.setHours(6, 0, 0, 0); // Approximate sunrise at 6 AM
  
  // Adjust for longitude (very rough approximation)
  const longitudeOffset = lng / 15; // 15 degrees per hour
  sunrise.setHours(sunrise.getHours() - longitudeOffset);
  
  return sunrise;
}

export function getNextSunrise(lat: number, lng: number): Date {
  const now = new Date();
  const todaySunrise = calculateSunrise(lat, lng, now);
  
  if (now < todaySunrise) {
    return todaySunrise;
  } else {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return calculateSunrise(lat, lng, tomorrow);
  }
}
