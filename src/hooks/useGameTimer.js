import { useState, useEffect } from 'react';

export function useGameTimer(activeUntilIsoString) {
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    if (!activeUntilIsoString) {
      setTimeLeft(0);
      return;
    }

    const updateTimer = () => {
      const targetTime = new Date(activeUntilIsoString).getTime();
      const now = Date.now();
      const diffInMs = targetTime - now;
      
      const secondsLeft = Math.max(0, Math.ceil(diffInMs / 1000));
      setTimeLeft(secondsLeft);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 200);

    return () => clearInterval(interval);
  }, [activeUntilIsoString]);

  return timeLeft;
}