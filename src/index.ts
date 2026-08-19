import express from 'express';
import cors from 'cors';
import path from 'path';
import dotenv from 'dotenv';
import ingestRoutes from './routes/ingestRoutes';
import mentionsRoutes from './routes/mentionsRoutes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Static dashboard assets
app.use(express.static(path.join(__dirname, '../')));

// Routers
app.use('/internal/mentions', ingestRoutes);
app.use('/mentions', mentionsRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../index.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
