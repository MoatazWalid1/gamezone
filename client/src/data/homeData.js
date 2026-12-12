export const heroSlides = [
  {
    id: 1, tab: 'GTA VI', status: 'OUT NOW', title: 'GTA VI',
    sub: 'The biggest game of the generation. Get it today.',
    platforms: ['PS5', 'Xbox'], priceEgp: 2900,
    cta: 'Get it now', link: '/products/grand-theft-aito-vi',
    image: '/hero/gta6.jpg',
  },
  {
    id: 2, tab: 'Consoles', status: 'IN STOCK', title: 'Next-gen Consoles',
    sub: 'PS5, Xbox and Switch with cash on delivery across Egypt.',
    platforms: ['PS5', 'Xbox', 'Switch'], priceEgp: 28999,
    cta: 'Shop consoles', link: '/products?category=Consoles',
    image: '/hero/consoles.jpg',
  },
  {
    id: 3, tab: 'Gift cards', status: 'INSTANT', title: 'Top-ups & Gift Cards',
    sub: 'V-Bucks, Robux and store credit delivered as a code.',
    platforms: ['PlayStation', 'Xbox', 'Steam'], priceEgp: 249,
    cta: 'Shop gift cards', link: '/products?category=Digital',
    image: '/hero/giftcards.jpg',
  },
];

export const platforms = [
  { id: 'ps5', name: 'PS5', sub: 'Games · Consoles · Accessories', bg: 'linear-gradient(135deg,#3a2a8c,#161033)' },
  { id: 'switch', name: 'Switch 2', sub: 'Games · Consoles · Accessories', bg: 'linear-gradient(135deg,#8c2a6b,#2a1030)' },
  { id: 'ps4', name: 'PS4', sub: 'Games · Accessories', bg: 'linear-gradient(135deg,#2a4a8c,#101a33)' },
  { id: 'pc', name: 'PC', sub: 'Game keys · Peripherals', bg: 'linear-gradient(135deg,#2a7a8c,#10282e)' },
];

export const featuredArrival = {
  id: 'f1', name: 'Featured Game Title', platform: 'PS5',
  desc: 'A short description of the featured new release goes here.', priceEgp: 2699,
};

export const smallArrivals = [
  { id: 's1', name: 'Handheld Console Bundle', priceEgp: 21999, icon: '🎮' },
  { id: 's2', name: 'Pro Wireless Controller', priceEgp: 4499, icon: '🕹️' },
  { id: 's3', name: 'Dual Charging Station', priceEgp: 899, icon: '🔌' },
  { id: 's4', name: 'Collector Pack', priceEgp: 1199, icon: '🎁' },
];

export const comingSoon = [
  { id: 'c1', name: 'Upcoming Game One', platform: 'PS5', date: '2027-01-15' },
  { id: 'c2', name: 'Upcoming Game Two', platform: 'PS5', date: '2027-01-29' },
  { id: 'c3', name: 'Upcoming Game Three', platform: 'Switch 2', date: '2027-02-12' },
  { id: 'c4', name: 'Upcoming Game Four', platform: 'PS5', date: '2027-02-26' },
  { id: 'c5', name: 'Upcoming Game Five', platform: 'Xbox', date: '2027-03-12' },
  { id: 'c6', name: 'Upcoming Game Six', platform: 'PC', date: '2027-03-26' },
];

export const giftBrands = [
  { id: 'psn', name: 'PlayStation', icon: '🎮', amounts: [250, 500, 1000, 2000] },
  { id: 'xbox', name: 'Xbox', icon: '🟢', amounts: [250, 500, 1000, 2000] },
  { id: 'steam', name: 'Steam', icon: '💨', amounts: [200, 400, 800, 1500] },
  { id: 'nintendo', name: 'Nintendo', icon: '🔴', amounts: [300, 600, 1200] },
  { id: 'roblox', name: 'Roblox', icon: '🧱', amounts: [200, 400, 800] },
  { id: 'fortnite', name: 'V-Bucks', icon: '⚡', amounts: [250, 500, 1000] },
];