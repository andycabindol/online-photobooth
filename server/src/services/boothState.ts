export type BoothCommandType = 'start' | 'reset';

export interface BoothCommand {
  type: BoothCommandType;
}

export type BoothPhase = 'idle' | 'capturing' | 'results';

let commandSeq = 0;
let lastAck = 0;
let lastCommand: BoothCommand = { type: 'start' };
let boothPhase: BoothPhase = 'idle';

export function issueCommand(type: BoothCommandType): number {
  commandSeq += 1;
  lastCommand = { type };
  return commandSeq;
}

export function pollCommand(ack: number): { seq: number; command: BoothCommand | null } {
  if (ack >= commandSeq) {
    return { seq: commandSeq, command: null };
  }
  return { seq: commandSeq, command: lastCommand };
}

export function acknowledgeCommand(seq: number): void {
  if (seq > lastAck) {
    lastAck = seq;
  }
}

export function setBoothPhase(phase: BoothPhase): void {
  boothPhase = phase;
}

export function getBoothPhase(): BoothPhase {
  return boothPhase;
}

export function getSessionActive(): boolean {
  return boothPhase !== 'idle';
}

export function getBoothStatus(): { sessionActive: boolean; phase: BoothPhase } {
  return { sessionActive: getSessionActive(), phase: boothPhase };
}

/** @deprecated use setBoothPhase */
export function setSessionActive(active: boolean): void {
  boothPhase = active ? 'capturing' : 'idle';
}
