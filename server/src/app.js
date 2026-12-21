const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const itemRoutes = require('./routes/items');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const allowedOrigin = process.env.CLIENT_ORIGIN;

app.use(cors(allowedOrigin ? { origin: allowedOrigin } : undefined));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/items', itemRoutes);
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});
app.use(errorHandler);

module.exports = app;
