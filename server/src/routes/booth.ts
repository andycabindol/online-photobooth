import { Router } from 'express';
import {
  acknowledgeCommand,
  getBoothStatus,
  issueCommand,
  pollCommand,
  setBoothPhase,
  type BoothCommandType,
  type BoothPhase,
} from '../services/boothState.js';

export const boothRouter = Router();

boothRouter.get('/status', (_req, res) => {
  res.json(getBoothStatus());
});

boothRouter.post('/status', (req, res) => {
  const { phase } = req.body as { phase?: BoothPhase };
  if (phase === 'idle' || phase === 'capturing' || phase === 'results') {
    setBoothPhase(phase);
    res.json(getBoothStatus());
    return;
  }
  res.status(400).json({ error: 'phase must be idle, capturing, or results' });
});

boothRouter.get('/poll', (req, res) => {
  const ack = parseInt(String(req.query.ack ?? '0'), 10) || 0;
  res.json(pollCommand(ack));
});

boothRouter.post('/command', (req, res) => {
  const { type } = req.body as { type?: string };
  if (type !== 'start' && type !== 'reset') {
    res.status(400).json({ error: 'Unknown command' });
    return;
  }
  const seq = issueCommand(type as BoothCommandType);
  res.json({ seq, type });
});

boothRouter.post('/ack', (req, res) => {
  const { seq } = req.body as { seq?: number };
  if (typeof seq !== 'number') {
    res.status(400).json({ error: 'seq required' });
    return;
  }
  acknowledgeCommand(seq);
  res.json({ ok: true });
});
