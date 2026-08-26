const express = require('express');
const userRoutes = require('./routes/userRoutes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(express.json());

app.get('/health', (req, res) => res.status(200).json({ status: 'ok' }));

app.use('/api/users', userRoutes);

// Must be registered last, in this order
app.use(notFound);
app.use(errorHandler);

module.exports = app;
