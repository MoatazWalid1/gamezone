export const mockProducts = [
  { id: 1, name: 'PlayStation 5 Slim', slug: 'ps5-slim', category: 'Consoles', priceEgp: 28999, stock: 5, imageUrl: '/products/ps5.jpg' },
  { id: 2, name: 'DualSense Controller', slug: 'dualsense', category: 'Controllers', priceEgp: 3299, stock: 12, imageUrl: '/products/dualsense.jpg' },
  { id: 3, name: 'Xbox Wireless Controller', slug: 'xbox-controller', category: 'Controllers', priceEgp: 2999, stock: 8, imageUrl: '/products/xbox-controller.jpg' },
  {
    id: 4,
    name: 'Razer BlackShark',          // add the exact model name here
    slug: 'razer-blackshark',
    category: 'Peripherals',
    priceEgp: 3800,
    stock: 10,
    imageUrl: '',
    description: 'Gaming headset in black or green.',
    specs: [
      ['Brand', 'Razer'],
      ['Colors', 'Black, Green'],
      // add more rows from the box or supplier sheet, e.g. ['Connection', '...']
    ],
    colors: [
      { name: 'Black', hex: '#1a1a1a', imageUrl: '/products/blackshark-black.jpg', stock: 6 },
      { name: 'Green', hex: '#44d62c', imageUrl: '/products/blackshark-green.jpg', stock: 4 },
    ],
  },
  { id: 5, name: '1000 V-Bucks', slug: 'vbucks-1000', category: 'Digital', priceEgp: 249, stock: 100, imageUrl: '' },
  { id: 6, name: 'Action Adventure Game (PS5)', slug: 'action-adventure-ps5', category: 'Games', priceEgp: 2699, stock: 15, imageUrl: '' },
  { id: 7, name: 'Racing Game (Xbox)', slug: 'racing-xbox', category: 'Games', priceEgp: 2399, stock: 10, imageUrl: '' },
];