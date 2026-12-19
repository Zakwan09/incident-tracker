const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { clientUrl, nodeEnv } = require('./config/env');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(helmet());
app.use(cors({ origin: clientUrl }));
app.use(express.json({ limit: '100kb' }));
if (nodeEnv === 'development') app.use(morgan('dev'));

app.get('/api/health', (req, res) => res.json({ success: true, status: 'ok' }));
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/users', require('./routes/user.routes'));
app.use('/api/services', require('./routes/service.routes'));
app.use('/api/incidents', require('./routes/incident.routes'));
app.use('/api/stats', require('./routes/stats.routes'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
