
const express = require('express');
require('dotenv').config();

const app = express();

app.use(express.static('public'));

app.get('/api/genres', async (req, res) => {
    try {
        const response = await fetch(
            `https://api.rawg.io/api/genres?key=${process.env.RAWG_API_KEY}`
        );

        const data = await response.json();

        res.json(data.results);

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to get genres' });
    }
});


app.get('/api/games', async (req, res) => {

    try {

        const search = req.query.search || '';
        const genre = req.query.genre || '';

        const url = new URL('https://api.rawg.io/api/games');

        url.searchParams.set('key', process.env.RAWG_API_KEY);
        url.searchParams.set('page_size', '20');

        if (search) {
            url.searchParams.set('search', search);
        }

        if (genre) {
           url.searchParams.set('genres', genre);
        }

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`RAWG error: ${response.status}`);
        }

        const data = await response.json();

        res.json(data.results);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            error: 'Failed to get games'
        });

    }

});


app.listen(3000, () => {
    console.log('Server running on http://localhost:3000');
});
