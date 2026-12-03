require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const healthRouter = require('./routes/health.js');
const authRouter = require('./routes/auth.js');

// MongoDB connection
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => console.log('MongoDB connected'))
  .catch((err) => console.error('MongoDB connection error:', err));

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);

const incidentRouter = require('./routes/incidents');
const hospitalRouter = require('./routes/hospitals');
const adminRouter = require('./routes/admin');
const responderRouter = require('./routes/responders');
app.use('/api/incidents', incidentRouter);
app.use('/api/hospitals', hospitalRouter);
app.use('/api/admin', adminRouter);
app.use('/api/responders', responderRouter);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
