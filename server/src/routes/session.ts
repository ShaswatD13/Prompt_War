import { Router } from 'express';
import {
  handleMessage,
  handleReveal,
  isTutorLanguage,
  listPractices,
  newRun,
  readSession,
  setSessionLanguage,
  startSession,
} from '../services/tutorOrchestrator.js';
import { isAiConfigured } from '../services/aiService.js';
import { getProviderHealth } from '../services/providerHealth.js';
import { isPracticeId } from '../data/practiceProblems.js';
import { publicPracticeFor } from '../data/conceptCard.js';

const router = Router();

router.get('/health', (_req, res) => {
  const health = getProviderHealth();
  const configured = isAiConfigured();
  res.json({
    ok: true,
    service: 'MindMate AI',
    aiConfigured: configured,
    /** Ready for live tutoring when key present and last status is not a hard error. */
    aiReady: configured && health.status !== 'error' && health.status !== 'missing_key',
    provider: {
      status: configured ? health.status : 'missing_key',
      lastError: health.lastError,
      lastCode: health.lastCode,
      lastCheckedAt: health.lastCheckedAt,
    },
    timestamp: new Date().toISOString(),
  });
});

router.get('/practice', (_req, res) => {
  res.json({
    practices: listPractices(),
    default: publicPracticeFor('primary'),
  });
});

router.post('/session', (req, res) => {
  const raw = req.body?.practiceId;
  const practiceId = isPracticeId(raw) ? raw : 'primary';
  const session = startSession(practiceId);
  res.status(201).json(session);
});

router.get('/session/:id', (req, res) => {
  const session = readSession(req.params.id);
  if (!session) return res.status(404).json({ error: 'Session not found' });
  return res.json(session);
});

router.post('/session/:id/message', async (req, res) => {
  try {
    const message = typeof req.body?.message === 'string' ? req.body.message : '';
    if (message.length > 4000) {
      return res.status(400).json({ error: 'Message too long (max 4000 characters)' });
    }
    const clientRequestId =
      typeof req.body?.clientRequestId === 'string' ? req.body.clientRequestId : undefined;
    const session = await handleMessage(req.params.id, message, clientRequestId);
    return res.json(session);
  } catch (err) {
    const e = err as Error & { status?: number; code?: string };
    return res.status(e.status || 500).json({
      error: e.message || 'Internal error',
      code: e.code,
    });
  }
});

router.post('/session/:id/reveal', async (req, res) => {
  try {
    const session = await handleReveal(req.params.id);
    return res.json(session);
  } catch (err) {
    const e = err as Error & { status?: number };
    return res.status(e.status || 500).json({ error: e.message || 'Internal error' });
  }
});

router.post('/session/:id/new-run', (req, res) => {
  const existing = readSession(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Session not found' });
  const raw = req.body?.practiceId;
  const practiceId = isPracticeId(raw) ? raw : undefined;
  const session = newRun(req.params.id, practiceId);
  return res.status(201).json(session);
});

router.patch('/session/:id/preferences', (req, res) => {
  try {
    const language = req.body?.language;
    if (!isTutorLanguage(language)) {
      return res.status(400).json({ error: 'language must be en | hi | hinglish' });
    }
    const session = setSessionLanguage(req.params.id, language);
    return res.json(session);
  } catch (err) {
    const e = err as Error & { status?: number };
    return res.status(e.status || 500).json({ error: e.message || 'Internal error' });
  }
});

export default router;
