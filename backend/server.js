const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();


const issueRoutes = require('./routes/issueRoutes');
const authRoutes = require('./routes/authRoutes');

const app = express();

app.use(cors());
app.use(express.json());

let connection;
app.use('/api', async (_req, res, next) => {
  try {
    if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
      throw new Error('Missing configuration');
    }
    connection ||= mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 8000,
      maxPoolSize: 5
    });
    await connection;
  } catch {
    connection = undefined;
    return res.status(503).json({ message: 'Database unavailable. Check server configuration.' });
  }
  next();
});

app.get('/', (req, res) => {
  res.send('Civic Tech API is running...');
});

app.use('/api/issues', issueRoutes);
app.use('/api/auth', authRoutes);

if (require.main === module) {
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`Server running on port ${port}`));
}

module.exports = app;
