// index.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const postsRouter = require('./routes/posts');

const app = express();

app.use(cors()); // allow requests from frontend (in dev)
app.use(express.json()); // parse JSON bodies

// Serve uploaded images statically (so /uploads/<filename> is accessible)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// routes
app.use('/posts', postsRouter);

// simple health
app.get('/', (req, res) => res.send('Express blog API is running'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
