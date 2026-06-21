const express = require('express');
const path = require('path');
const axios = require('axios');
const app = express();
const PORT = 3000;

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

const database = {
    "javascript": [
        "https://javascript.info",
        "https://mozilla.org"
    ],
    "node": [
        "https://nodejs.org",
        "https://expressjs.com"
    ],
    "html": [
        "https://whatwg.org",
        "https://mozilla.org"
    ]
};

app.get('/api/search', (req, res) => {
    const keyword = req.query.keyword?.toLowerCase().trim();
    if (!keyword) {
        return res.status(400).json({ error: "Ключевое слово не указано" });
    }
    const urls = database[keyword];
    if (!urls) {
        return res.status(404).json({ error: "Ничего не найдено" });
    }
    res.json({ urls });
});

app.get('/api/download', async (req, res) => {
    const targetUrl = req.query.url;
    if (!targetUrl) {
        return res.status(400).json({ error: "URL не указан" });
    }
    try {
        const response = await axios({
            method: 'get',
            url: targetUrl,
            responseType: 'stream'
        });
        const totalBytes = parseInt(response.headers['content-length'], 10) || 0;
        res.setHeader('Content-Type', 'application/json');
        let downloadedBytes = 0;
        let htmlContent = '';

        response.data.on('data', (chunk) => {
            downloadedBytes += chunk.length;
            htmlContent += chunk.toString();
            const progress = totalBytes ? Math.round((downloadedBytes / totalBytes) * 100) : 0;
            res.write(JSON.stringify({ type: 'progress', downloadedBytes, totalBytes, progress }) + '\n');
        });

        response.data.on('end', () => {
            res.write(JSON.stringify({ type: 'success', content: htmlContent }) + '\n');
            res.end();
        });
    } catch (error) {
        res.write(JSON.stringify({ type: 'error', message: error.message }) + '\n');
        res.end();
    }
});

app.listen(PORT, () => {
    console.log(`Сервер запущен: http://localhost:${PORT}`);
});