import { sleep } from 'k6';

// Think time: pausa aleatória entre min e max segundos.
export function thinkTime(min, max) {
  sleep(min + Math.random() * (max - min));
}
