import { useState, useEffect, useRef } from 'react';
import styles from './RestTimer.module.css';

interface RestTimerProps {
  initialSeconds: number;
  onComplete?: () => void;
  autoStart?: boolean;
}

export const RestTimer = ({ initialSeconds, onComplete, autoStart = false }: RestTimerProps) => {
  const [seconds, setSeconds] = useState(initialSeconds);
  const [isRunning, setIsRunning] = useState(autoStart);
  const [hasCompleted, setHasCompleted] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // Create audio element for notification sound
    audioRef.current = new Audio('/sounds/rest-end.mp3');
  }, []);

  useEffect(() => {
    if (isRunning && seconds > 0) {
      intervalRef.current = setInterval(() => {
        setSeconds((prev) => {
          if (prev <= 1) {
            setIsRunning(false);
            setHasCompleted(true);
            // Play sound
            audioRef.current?.play().catch(err => console.error('Audio play failed:', err));
            onComplete?.();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning, seconds, onComplete]);

  const toggleTimer = () => {
    setIsRunning((prev) => !prev);
    setHasCompleted(false);
  };

  const resetTimer = () => {
    setSeconds(initialSeconds);
    setIsRunning(false);
    setHasCompleted(false);
  };

  const addTime = (amount: number) => {
    setSeconds((prev) => Math.max(0, prev + amount));
  };

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = ((initialSeconds - seconds) / initialSeconds) * 100;

  return (
    <div className={`${styles.restTimer} ${hasCompleted ? styles.completed : ''}`}>
      <div className={styles.timerDisplay}>
        <svg className={styles.progressRing} width="120" height="120">
          <circle
            className={styles.progressRingBackground}
            cx="60"
            cy="60"
            r="54"
          />
          <circle
            className={styles.progressRingCircle}
            cx="60"
            cy="60"
            r="54"
            style={{
              strokeDashoffset: 339.292 - (339.292 * progress) / 100,
            }}
          />
        </svg>
        <div className={styles.timeText}>
          <span className={styles.time}>{formatTime(seconds)}</span>
          {hasCompleted && <span className={styles.completedText}>Rest Complete!</span>}
        </div>
      </div>

      <div className={styles.controls}>
        <button
          className={styles.controlButton}
          onClick={toggleTimer}
          aria-label={isRunning ? 'Pause' : 'Start'}
        >
          {isRunning ? '⏸' : '▶'}
        </button>
        <button
          className={styles.controlButton}
          onClick={resetTimer}
          aria-label="Reset"
        >
          ↻
        </button>
      </div>

      <div className={styles.timeAdjust}>
        <button onClick={() => addTime(-15)} className={styles.adjustButton}>
          -15s
        </button>
        <button onClick={() => addTime(-5)} className={styles.adjustButton}>
          -5s
        </button>
        <button onClick={() => addTime(5)} className={styles.adjustButton}>
          +5s
        </button>
        <button onClick={() => addTime(15)} className={styles.adjustButton}>
          +15s
        </button>
      </div>
    </div>
  );
};
