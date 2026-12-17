import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  ChatHistoryItem,
  DragonPersonaPayload,
  generateBotChallengeReply,
  generateDragonChatReply,
  generateDragonChatter,
} from './src/game/dragonBrain';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/dragon-chat', (req, res) => {
    try {
      const {
        dragon,
        playerName,
        playerScales,
        playerCosmetics,
        message,
        challengeRequest,
        friendRequest,
        channel,
        nearbyContext,
      } = req.body as {
        dragon: DragonPersonaPayload;
        playerName: string;
        playerScales?: number;
        playerCosmetics?: string;
        message: string;
        challengeRequest?: { type: string; label: string } | null;
        friendRequest?: boolean;
        channel: 'dm' | 'plaza';
        history?: ChatHistoryItem[];
        nearbyContext?: string;
      };

      if (!dragon || !dragon.name || typeof message !== 'string') {
        res.status(400).json({ error: 'Missing dragon profile or message.' });
        return;
      }

      const result = generateDragonChatReply({
        dragon,
        playerName: playerName || 'Pip',
        playerScales,
        playerCosmetics,
        message,
        challengeRequest,
        friendRequest,
        channel: channel || 'dm',
        nearbyContext,
      });

      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to process dragon chat.';
      res.status(400).json({ error: msg });
    }
  });

  app.post('/api/dragon-chatter', (req, res) => {
    try {
      const { dragons, playerName, recentPlaza } = req.body as {
        dragons: DragonPersonaPayload[];
        playerName: string;
        recentPlaza?: ChatHistoryItem[];
      };

      if (!Array.isArray(dragons) || dragons.length === 0) {
        res.status(400).json({ error: 'No dragons provided.' });
        return;
      }

      const result = generateDragonChatter({
        dragons,
        playerName: playerName || 'Pip',
        recentPlaza,
      });

      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate dragon chatter.';
      res.status(400).json({ error: msg });
    }
  });

  app.post('/api/bot-challenge-reply', (req, res) => {
    try {
      const { responder, challengerName, game, challengeText } = req.body as {
        responder: DragonPersonaPayload;
        challengerName: string;
        game: string;
        challengeText: string;
      };

      if (!responder || !challengerName || !game) {
        res.status(400).json({ error: 'Missing bot challenge parameters.' });
        return;
      }

      const result = generateBotChallengeReply({
        responder,
        challengerName,
        game,
        challengeText: challengeText || '',
      });

      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to process bot challenge reply.';
      res.status(400).json({ error: msg });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Dragon Hoard & Territory server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
