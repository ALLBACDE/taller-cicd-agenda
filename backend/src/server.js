const path = require('path');
const { createApp } = require('./app');

const PORT = process.env.PORT || 3000;
const staticDir = process.env.STATIC_DIR || path.join(__dirname, '..', 'public');

createApp({ staticDir }).listen(PORT, () => {
  console.log(`Agenda SaaS escuchando en http://localhost:${PORT}`);
});
