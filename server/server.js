require('dotenv').config();

const express = require('express');
const cors = require('cors');

const connectDB = require('./config/DBconnect');
const authRoutes = require('./routes/auth');
const taskRoutes = require('./routes/tasks');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();
const clientOrigin = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .trim()
  .replace(/\/+$/, '');

// Let the React app call this API and read JSON request bodies.
app.use(
  cors({
    origin: clientOrigin
  })
);
app.use(express.json({ limit: '10kb' }));

// A quick check to see if the server is responding.
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Keep login routes and task routes in their own files.
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);

// These should be last so they can handle unmatched routes and errors.
app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  try {
    // Do not start the API unless the secret is set.
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is missing. Copy server/.env.example to server/.env.');
    }

    await connectDB();

    const port = process.env.PORT || 5000;
    app.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
};

// Only start the listener when this file is run with node.
if (require.main === module) {
  startServer();
}

module.exports = app;
