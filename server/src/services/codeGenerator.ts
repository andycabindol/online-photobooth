import { GOLDEN_TICKET_CODE } from '../config.js';
import { codeExists } from '../db/index.js';

function randomThreeDigit(): string {
  return String(Math.floor(Math.random() * 900) + 100);
}

export function generateRegularCode(): string {
  let code = randomThreeDigit();
  let attempts = 0;
  while ((code === GOLDEN_TICKET_CODE || codeExists(code)) && attempts < 500) {
    code = randomThreeDigit();
    attempts++;
  }
  if (code === GOLDEN_TICKET_CODE || codeExists(code)) {
    throw new Error('Unable to generate unique gift code');
  }
  return code;
}

export interface CodeAssignment {
  code: string;
  isGoldenTicket: boolean;
}

export function assignGiftCode(options: {
  forceGolden: boolean;
  mode: 'OFF' | 'ARMED' | 'FIRED';
  probability: number;
  alreadyAwarded: boolean;
}): CodeAssignment {
  const { forceGolden, mode, probability, alreadyAwarded } = options;

  if (alreadyAwarded) {
    return { code: generateRegularCode(), isGoldenTicket: false };
  }

  if (forceGolden) {
    return { code: GOLDEN_TICKET_CODE, isGoldenTicket: true };
  }

  if (mode === 'ARMED') {
    const roll = Math.random();
    if (roll < probability) {
      return { code: GOLDEN_TICKET_CODE, isGoldenTicket: true };
    }
  }

  return { code: generateRegularCode(), isGoldenTicket: false };
}
