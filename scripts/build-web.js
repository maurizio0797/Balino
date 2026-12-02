// Copies the game into www/, the folder the Android app is packed from.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
fs.mkdirSync(path.join(root, 'www'), { recursive: true });
fs.copyFileSync(path.join(root, 'index.html'), path.join(root, 'www', 'index.html'));
console.log('www/index.html ready');
