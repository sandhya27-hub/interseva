import 'dotenv/config';
import express, {type Request, type Response} from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  handleGenerateQuestionRequest,
  handleScoreAttemptRequest,
} from './src/lib/apiHandlers.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({limit: '32kb'}));

  app.post('/api/questions/generate', async (req: Request, res: Response) => {
    const result = await handleGenerateQuestionRequest(
      req.body,
      req.ip || 'unknown',
    );
    res.setHeader('Cache-Control', 'no-store');
    res.status(result.status).json(result.data);
  });

  app.post('/api/attempts/score', async (req: Request, res: Response) => {
    const result = await handleScoreAttemptRequest(
      req.body,
      req.ip || 'unknown',
    );
    res.setHeader('Cache-Control', 'no-store');
    res.status(result.status).json(result.data);
  });

  if (!IS_PRODUCTION) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Interseva server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
