// server.js
require('dotenv').config();
const { createApp } = require('./app');

const PORT = process.env.PORT || 4000
createApp().listen(PORT, () => {
    console.log(`Api Gateway running on port ${PORT}`);
})
