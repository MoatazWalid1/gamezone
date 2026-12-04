let cart = [];
let selectedGame = null;
async function getGames(search = '', genre = '') {
    try {
        const params = new URLSearchParams();

        params.set('search', search);
        params.set('genre', genre);

        const response = await fetch('/api/games?' + params.toString());

        if (!response.ok) {
            throw new Error('Failed to load games');
        }

        
        const games = await response.json();

        const container = document.getElementById('games-container');
        container.innerHTML = '';

        if (games.length === 0) {
            container.textContent = 'No games found!';
            return;
        }

        games.forEach(game => {
            const card = document.createElement('div');
            card.className = 'game-card';

            card.onclick = function() {
                showGameDetails(game);
                };

            const image = document.createElement('img');
            image.src = game.background_image || '';
            image.alt = game.name;

            const name = document.createElement('h3');
            name.textContent = game.name;

            const rating = document.createElement('p');
            rating.textContent = 'Rating: ' + game.rating;

            const release = document.createElement('p');
            release.textContent = 'Released: ' + (game.released || 'Unknown');

            card.appendChild(image);
            card.appendChild(name);
            card.appendChild(rating);
            card.appendChild(release);

            container.appendChild(card);
        });

    } catch (error) {
        console.error(error);

        document.getElementById('games-container').textContent =
            'Could not load games. Please try again.';
    }
}

function searchGames() {
    const search = document.getElementById('search').value;
    const genre = document.getElementById('genre').value;

    getGames(search, genre);
}

function filterGames() {
    const search = document.getElementById('search').value;
    const genre = document.getElementById('genre').value;

    getGames(search, genre);
}

getGames();

function showGameDetails(game) {

    selectedGame = game;

    const container = document.getElementById('games-container');

    container.innerHTML = `
        <div class="game-details">

            <img src="${game.background_image}" alt="${game.name}">

            <div class="details-info">

                <h2>${game.name}</h2>

                <p>Rating: ${game.rating || 'Not available'}</p>

                <p>Released: ${game.released || 'Unknown'}</p>

                <p>Price: 999 EGP</p>

                <p>Available platforms:</p>

                <p>
                    ${game.platforms
                        ? game.platforms.map(p => p.platform.name).join(', ')
                        : 'Unknown'}
                </p>

                <button onclick="addToCart()">
                    Add to Cart
                </button>

                <button onclick="getGames()">
                    Back to Games
                </button>

            </div>

        </div>
    `;
}

function addToCart() {

    if (!selectedGame) {
        return;
    }

    const existingGame = cart.find(
        game => game.id === selectedGame.id
    );

    if (existingGame) {
        alert('This game is already in your cart!');
        return;
    }

    cart.push({
        ...selectedGame,
        price: 999
    });

    updateCartCount();

    alert('Game added to cart successfully!');
}


function updateCartCount() {

    document.getElementById('cart-count').textContent = cart.length;

}


function showCart() {

    const container = document.getElementById('games-container');

    let total = 0;

    let cartHTML = `
        <h2>Your Shopping Cart</h2>
    `;

    if (cart.length === 0) {

        cartHTML += '<p>Your cart is empty!</p>';

    } else {

        cart.forEach((game, index) => {

            total += game.price;

            cartHTML += `
                <div class="game-card">

                    <img src="${game.background_image}" alt="${game.name}">

                    <h3>${game.name}</h3>

                    <p>Price: ${game.price} EGP</p>

                    <button onclick="removeFromCart(${index})">
                        Remove
                    </button>

                </div>
            `;
        });

        cartHTML += `
            <h2>Total: ${total} EGP</h2>
        `;
    }

    cartHTML += `
        <button onclick="getGames()">
            Back to Games
        </button>
    `;

    container.innerHTML = cartHTML;
}


function removeFromCart(index) {

    cart.splice(index, 1);

    updateCartCount();

    showCart();
}