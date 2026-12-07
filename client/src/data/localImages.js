// Photos stored in client/public/products, matched by product slug.
// Remove an entry once the real Cloudinary image works for that product.
// A missing file is harmless: the card shows the 🎮 placeholder.
export const localImages = {
  // Products already in the database
  'razer-blackshark': {
    main: '/products/blackshark-black.jpg',
    variants: {
      Black: '/products/blackshark-black.jpg',
      Green: '/products/blackshark-green.jpg',
    },
  },
  'cougar-armor-one': { main: '/products/cougar-armor-one.jpg' },
  'xbox-game-pass-ultimate': { main: '/products/game-pass.jpg' },
  'roblox-robux-card': { main: '/products/robux.jpg' },
  'psn-gift-card-us': { main: '/products/psn.jpg' },
  'fortnite-vbucks': { main: '/products/vbucks.jpg' },
  'logitech-g-pro-x-superlight': { main: '/products/logitech-g-pro-x.jpg' },
  'hyperx-cloud-ii': { main: '/products/hyperx-cloud-2.jpg' },
  'xbox-wireless-controller': { main: '/products/xbox-controller.jpg' },
  'dualsense-controller': { main: '/products/dualsense.jpg' },
  'dragon-ball-sparking-zero': { main: '/products/dragon-ball-sparking-zero.jpg' },
  'spider-man-2-ps5': { main: '/products/spider-man-2.jpg' },

  // Photos you already have. The slugs below are my best guesses, so check them
  // against /api/v1/products?page=2 (or after Person 2 adds the products).
  'ps5-slim': { main: '/products/ps5.jpg' },
  'xbox-series-s': { main: '/products/xbox-series-s.jpg' },
  'nintendo-switch': { main: '/products/nintendo-switch.jpg' },
  'itunes-gift-card-25': { main: '/products/itunes.jpg' },
  'dxracer-razer-special-edition': { main: '/products/dxracer-razer.jpg' },
  'game-seat-gy013-black': { main: '/products/gy013-chair.jpg' },
};