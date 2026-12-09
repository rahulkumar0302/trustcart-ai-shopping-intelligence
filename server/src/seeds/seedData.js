function buildPriceHistory(basePrice, volatility = 0.14, days = 90) {
  const history = [];
  const now = Date.now();
  const stepDays = 5;
  for (let d = days; d >= 0; d -= stepDays) {
    const wave = Math.sin(d * 0.23) * (volatility * 0.65) + Math.cos(d * 0.11) * (volatility * 0.35);
    const price = Math.max(19, Math.round(basePrice * (1 + wave)));
    history.push({
      price,
      date: new Date(now - d * 24 * 60 * 60 * 1000),
      seller: d % 10 === 0 ? 'TechDirect Outlet (Sample)' : 'TrustCart Sample Retail',
      dataSource: 'sample',
    });
  }
  return history;
}

export const seedCategories = [
  {
    name: 'Audio & Headphones',
    slug: 'audio-headphones',
    description: 'Noise-canceling headphones, studio earbuds, and wireless speakers.',
    icon: 'Headphones',
  },
  {
    name: 'Laptops & Computing',
    slug: 'laptops-computing',
    description: 'Ultrabooks, creator workstations, and portable productivity laptops.',
    icon: 'Laptop',
  },
  {
    name: 'Smartwatches & Wearables',
    slug: 'smartwatches-wearables',
    description: 'Fitness trackers, GPS sport watches, and everyday smartwatches.',
    icon: 'Watch',
  },
  {
    name: 'Home & Kitchen',
    slug: 'home-kitchen',
    description: 'Smart air purifiers, espresso machines, and robotic floor care.',
    icon: 'Home',
  },
  {
    name: 'Cameras & Creator Gear',
    slug: 'cameras-creator',
    description: 'Mirrorless cameras, action cams, and creator microphones.',
    icon: 'Camera',
  },
  {
    name: 'Monitors & Gaming',
    slug: 'monitors-gaming',
    description: 'OLED gaming displays, ergonomic keyboards, and precision mice.',
    icon: 'Monitor',
  },
];

export const seedProductsData = [
  {
    name: 'Sony WH-1000XM5 Wireless Noise-Canceling Headphones',
    slug: 'sony-wh-1000xm5-anc-headphones',
    brand: 'Sony',
    categorySlug: 'audio-headphones',
    description:
      'Flagship over-ear wireless headphones featuring dual-processor Active Noise Cancellation, 8 microphones for crisp call clarity, 30-hour battery life, and multipoint Bluetooth 5.2 connectivity.',
    currentPrice: 328,
    originalPrice: 399,
    images: [
      'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=900&q=80',
    ],
    specifications: {
      'Battery Life': 'Up to 30 hours (ANC on)',
      'Noise Cancellation': 'Multi-Microphone Dual Processor ANC',
      Connectivity: 'Bluetooth 5.2, 3.5mm, USB-C',
      Weight: '250g',
      'Fast Charge': '3 min charge = 3 hours playback',
      Codec: 'LDAC, AAC, SBC',
    },
    tags: ['anc', 'wireless', 'travel', 'commute', 'audiophile'],
    sellers: [
      {
        sellerName: 'AudioVault Direct (Sample)',
        price: 328,
        shipping: 'Free 2-day delivery',
        inStock: true,
        sellerRating: 4.8,
        dataSource: 'sample',
      },
      {
        sellerName: 'Metro Electronics (Sample)',
        price: 349,
        shipping: 'Free standard shipping',
        inStock: true,
        sellerRating: 4.6,
        dataSource: 'sample',
      },
      {
        sellerName: 'SoundWave Outlet (Sample)',
        price: 359,
        shipping: '$5.99 shipping',
        inStock: true,
        sellerRating: 4.4,
        dataSource: 'sample',
      },
    ],
    priceHistory: buildPriceHistory(345, 0.14),
    reviews: [
      {
        authorName: 'Maya Chen',
        rating: 5,
        title: 'Best ANC for flights and open offices',
        comment:
          'Wore these on an 11-hour flight and engine drone basically vanished. Multipoint switching between my MacBook and phone works seamlessly. Wish the earcups folded flat into a smaller case though.',
        verifiedPurchase: true,
        helpfulCount: 34,
      },
      {
        authorName: 'David Park',
        rating: 4,
        title: 'Incredible comfort and mic quality, bulky case',
        comment:
          'Lighter on the head than the XM4 and call clarity in windy streets is noticeably better. My only gripe is the non-folding hinge makes the carrying case take up extra backpack space.',
        verifiedPurchase: true,
        helpfulCount: 19,
      },
      {
        authorName: 'Elena Rostova',
        rating: 4,
        title: 'Great sound after EQ tweak',
        comment:
          'Out of the box the bass is a bit warm, but 2 minutes in the Sony app EQ dials it in nicely. Battery easily lasts a full work week.',
        verifiedPurchase: true,
        helpfulCount: 12,
      },
      {
        authorName: 'Lucas Meyer',
        rating: 3,
        title: 'Headband pressure after 4 hours',
        comment:
          'ANC is top tier, no doubt. However the narrower headband creates a hotspot on the top of my head during long editing sessions.',
        verifiedPurchase: true,
        helpfulCount: 8,
      },
    ],
  },
  {
    name: 'Bose QuietComfort Ultra Wireless Headphones',
    slug: 'bose-quietcomfort-ultra-headphones',
    brand: 'Bose',
    categorySlug: 'audio-headphones',
    description:
      'Plush over-ear ANC headphones built for all-day wear with CustomTune sound calibration, Immersive Audio spatial mode, and folding earcups.',
    currentPrice: 379,
    originalPrice: 429,
    images: [
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
    ],
    specifications: {
      'Battery Life': 'Up to 24 hours (18h Immersive)',
      'Noise Cancellation': 'Bose CustomTune Active ANC',
      Connectivity: 'Bluetooth 5.3, 2.5mm-to-3.5mm, USB-C',
      Weight: '254g',
      Foldable: 'Yes, compact hard case',
      Codec: 'aptX Adaptive, AAC, SBC',
    },
    tags: ['anc', 'comfort', 'travel', 'foldable'],
    sellers: [
      {
        sellerName: 'SoundHub Official (Sample)',
        price: 379,
        shipping: 'Free 2-day delivery',
        inStock: true,
        sellerRating: 4.9,
        dataSource: 'sample',
      },
      {
        sellerName: 'Metro Electronics (Sample)',
        price: 399,
        shipping: 'Free shipping',
        inStock: true,
        sellerRating: 4.6,
        dataSource: 'sample',
      },
    ],
    priceHistory: buildPriceHistory(395, 0.11),
    reviews: [
      {
        authorName: 'Noah Brooks',
        rating: 5,
        title: 'Unmatched earcup comfort',
        comment:
          'I wear glasses and these are the only ANC headphones I can keep on for 6 hours straight without temple soreness. Folding design fits neatly in my sling.',
        verifiedPurchase: true,
        helpfulCount: 27,
      },
      {
        authorName: 'Priya Nair',
        rating: 4,
        title: 'Amazing ANC, slightly shorter battery',
        comment:
          'Noise cancellation beats everything else I tested. Battery drops faster if you leave Immersive Audio on, so I keep it in Quiet mode for travel.',
        verifiedPurchase: true,
        helpfulCount: 15,
      },
      {
        authorName: 'Samir Patel',
        rating: 3,
        title: 'Touch volume slider takes getting used to',
        comment:
          'Sound and comfort are stellar, though the capacitive volume strip occasionally registers accidental swipes when adjusting the earcup.',
        verifiedPurchase: true,
        helpfulCount: 6,
      },
    ],
  },
  {
    name: 'SoundPulse Pro X9 ANC Earbuds',
    slug: 'soundpulse-pro-x9-anc-earbuds',
    brand: 'SoundPulse',
    categorySlug: 'audio-headphones',
    description:
      'Budget-friendly true wireless earbuds claiming hybrid 45dB noise cancellation, wireless charging case, and IPX5 sweat resistance.',
    currentPrice: 79,
    originalPrice: 129,
    images: [
      'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=900&q=80',
    ],
    specifications: {
      'Battery Life': '7h buds / 28h with case',
      'Noise Cancellation': 'Hybrid ANC',
      Connectivity: 'Bluetooth 5.3, USB-C, Qi Wireless',
      'Water Resistance': 'IPX5',
      Weight: '48g total',
    },
    tags: ['budget', 'earbuds', 'gym', 'wireless'],
    sellers: [
      {
        sellerName: 'ValueGear Mart (Sample)',
        price: 79,
        shipping: 'Free shipping',
        inStock: true,
        sellerRating: 4.1,
        dataSource: 'sample',
      },
      {
        sellerName: 'GadgetExpress (Sample)',
        price: 89,
        shipping: '$4.99 shipping',
        inStock: true,
        sellerRating: 4.0,
        dataSource: 'sample',
      },
    ],
    priceHistory: buildPriceHistory(88, 0.22),
    // Intentional suspicious-pattern cluster for testing AI Review Analyzer & Admin Moderation
    reviews: [
      {
        authorName: 'User_9821A',
        rating: 5,
        title: 'Best product ever must buy 10/10!!',
        comment:
          'Amazing quality best earbuds ever created in the world fast shipping 100% recommend buy right now!!',
        verifiedPurchase: false,
        helpfulCount: 1,
        suspiciousScore: 78,
        suspiciousReasons: ['Unverified burst pattern', 'Generic superlative phrasing'],
      },
      {
        authorName: 'User_9822B',
        rating: 5,
        title: 'Best earbuds ever 10/10 must buy!!',
        comment:
          'Amazing quality best earbuds ever created fast delivery 100% recommend everyone buy this right now!!',
        verifiedPurchase: false,
        helpfulCount: 0,
        suspiciousScore: 82,
        suspiciousReasons: ['Near-duplicate phrasing', 'Unverified burst pattern'],
      },
      {
        authorName: 'User_9823C',
        rating: 5,
        title: 'Incredible 10/10 best purchase!!',
        comment:
          'Amazing sound quality best product ever 100% recommend fast shipping five stars!!',
        verifiedPurchase: false,
        helpfulCount: 0,
        suspiciousScore: 74,
        suspiciousReasons: ['Repetitive template keywords', 'Unverified purchase'],
      },
      {
        authorName: 'Hannah Lin',
        rating: 3,
        title: 'Decent for the gym, weak ANC and muffled mic',
        comment:
          'At $79 they stay in my ears during runs and sound fine for podcasts. However, ANC barely reduces traffic noise and friends say my voice sounds distant on calls.',
        verifiedPurchase: true,
        helpfulCount: 41,
      },
      {
        authorName: 'Marcus Vance',
        rating: 2,
        title: 'Left earbud stopped charging after 3 weeks',
        comment:
          'Case hinge feels flimsy and the left bud intermittently disconnects from the charging pins. Support took 9 days to reply.',
        verifiedPurchase: true,
        helpfulCount: 29,
      },
    ],
  },
  {
    name: 'Apple MacBook Air 15-inch (M3, 16GB / 512GB)',
    slug: 'apple-macbook-air-15-m3-16gb-512gb',
    brand: 'Apple',
    categorySlug: 'laptops-computing',
    description:
      'Thin fanless 15.3-inch Liquid Retina laptop powered by Apple M3 with 16GB unified memory, 512GB SSD, MagSafe 3, and up to 18 hours of battery life.',
    currentPrice: 1399,
    originalPrice: 1499,
    images: [
      'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80',
    ],
    specifications: {
      Processor: 'Apple M3 (8-core CPU, 10-core GPU)',
      Memory: '16GB Unified Memory',
      Storage: '512GB NVMe SSD',
      Display: '15.3-inch Liquid Retina (2880x1864)',
      'Battery Life': 'Up to 18 hours',
      Weight: '1.51 kg (3.3 lbs)',
      Ports: '2x Thunderbolt 3, MagSafe 3, 3.5mm jack',
    },
    tags: ['laptop', 'ultrabook', 'productivity', 'students', 'silent'],
    sellers: [
      {
        sellerName: 'Cupertino Authorized (Sample)',
        price: 1399,
        shipping: 'Free next-day delivery',
        inStock: true,
        sellerRating: 4.9,
        dataSource: 'sample',
      },
      {
        sellerName: 'TechDirect Outlet (Sample)',
        price: 1449,
        shipping: 'Free shipping',
        inStock: true,
        sellerRating: 4.7,
        dataSource: 'sample',
      },
    ],
    priceHistory: buildPriceHistory(1449, 0.08),
    reviews: [
      {
        authorName: 'Jordan Lee',
        rating: 5,
        title: 'Silent powerhouse with ridiculous battery life',
        comment:
          'Zero fan noise even with Docker, Figma, and 30 browser tabs open. Easily clears a 12-hour workday without bringing the charger.',
        verifiedPurchase: true,
        helpfulCount: 44,
      },
      {
        authorName: 'Rachel Kim',
        rating: 4,
        title: 'Love the 15-inch screen, wish it had 1 more USB-C port',
        comment:
          'Split-screen coding and writing feels effortless on the 15-inch panel. Only limitation is having only two Thunderbolt ports on the left side.',
        verifiedPurchase: true,
        helpfulCount: 18,
      },
    ],
  },
  {
    name: 'Lenovo ThinkPad X1 Carbon Gen 12 (Ultra 7, 32GB / 1TB)',
    slug: 'lenovo-thinkpad-x1-carbon-gen-12',
    brand: 'Lenovo',
    categorySlug: 'laptops-computing',
    description:
      'Featherweight business ultrabook featuring Intel Core Ultra 7, 32GB LPDDR5x RAM, 1TB PCIe Gen4 SSD, legendary tactile keyboard, and full port selection.',
    currentPrice: 1549,
    originalPrice: 1799,
    images: [
      'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=900&q=80',
    ],
    specifications: {
      Processor: 'Intel Core Ultra 7 155H',
      Memory: '32GB LPDDR5x',
      Storage: '1TB PCIe Gen4 SSD',
      Display: '14-inch 2.8K OLED Anti-Glare 120Hz',
      'Battery Life': 'Up to 13 hours',
      Weight: '1.09 kg (2.4 lbs)',
      Ports: '2x Thunderbolt 4, 2x USB-A, HDMI 2.1, Audio',
    },
    tags: ['business', 'windows', 'oled', 'lightweight', 'keyboard'],
    sellers: [
      {
        sellerName: 'EnterpriseTech Store (Sample)',
        price: 1549,
        shipping: 'Free 2-day delivery',
        inStock: true,
        sellerRating: 4.8,
        dataSource: 'sample',
      },
      {
        sellerName: 'LaptopHub (Sample)',
        price: 1629,
        shipping: 'Free shipping',
        inStock: true,
        sellerRating: 4.5,
        dataSource: 'sample',
      },
    ],
    priceHistory: buildPriceHistory(1640, 0.12),
    reviews: [
      {
        authorName: 'Victor Alvarez',
        rating: 5,
        title: 'Best keyboard on any laptop and crazy light',
        comment:
          'At 1.09 kg with HDMI and USB-A built in, I finally ditched dongles on business trips. 32GB RAM eats heavy spreadsheets and VMs alive.',
        verifiedPurchase: true,
        helpfulCount: 23,
      },
      {
        authorName: 'Claire Bennett',
        rating: 4,
        title: 'Gorgeous OLED screen, moderate battery',
        comment:
          'The 120Hz OLED display is razor sharp, though running at 80% brightness brings battery closer to 9 hours rather than 13.',
        verifiedPurchase: true,
        helpfulCount: 11,
      },
    ],
  },
  {
    name: 'ASUS Zenbook 14 OLED (Ryzen 7, 16GB / 1TB)',
    slug: 'asus-zenbook-14-oled-ryzen7',
    brand: 'ASUS',
    categorySlug: 'laptops-computing',
    description:
      'High-value 14-inch aluminum ultrabook with a vivid 120Hz OLED display, Ryzen 7 processor, 1TB SSD, and 75Wh battery under $950.',
    currentPrice: 899,
    originalPrice: 1099,
    images: [
      'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=80',
    ],
    specifications: {
      Processor: 'AMD Ryzen 7 8840HS',
      Memory: '16GB LPDDR5',
      Storage: '1TB NVMe SSD',
      Display: '14-inch FHD+ OLED 120Hz',
      'Battery Life': 'Up to 14 hours',
      Weight: '1.20 kg (2.65 lbs)',
      Ports: '2x USB-C, 1x USB-A, HDMI 2.1',
    },
    tags: ['budget-laptop', 'value', 'oled', 'students', 'portable'],
    sellers: [
      {
        sellerName: 'TechDirect Outlet (Sample)',
        price: 899,
        shipping: 'Free shipping',
        inStock: true,
        sellerRating: 4.7,
        dataSource: 'sample',
      },
      {
        sellerName: 'LaptopHub (Sample)',
        price: 949,
        shipping: 'Free shipping',
        inStock: true,
        sellerRating: 4.5,
        dataSource: 'sample',
      },
    ],
    priceHistory: buildPriceHistory(960, 0.13),
    reviews: [
      {
        authorName: 'Tessa Wright',
        rating: 5,
        title: 'Unbeatable price-to-spec ratio under $950',
        comment:
          'Getting a 1TB SSD, Ryzen 7, and an OLED panel at $899 feels like a steal. Build quality is solid aluminum with minimal flex.',
        verifiedPurchase: true,
        helpfulCount: 31,
      },
      {
        authorName: 'Omar Farooq',
        rating: 4,
        title: 'Speakers are average, everything else shines',
        comment:
          'Fast, cool, and crisp screen. Bottom-firing speakers are a bit thin for movies, so I pair it with headphones.',
        verifiedPurchase: true,
        helpfulCount: 9,
      },
    ],
  },
  {
    name: 'Garmin Forerunner 265 GPS Running Smartwatch',
    slug: 'garmin-forerunner-265-gps-watch',
    brand: 'Garmin',
    categorySlug: 'smartwatches-wearables',
    description:
      'AMOLED multisport GPS watch with dual-frequency satellite accuracy, Training Readiness metrics, HRV status, and 13-day smartwatch battery.',
    currentPrice: 399,
    originalPrice: 449,
    images: [
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80',
    ],
    specifications: {
      Display: '1.3-inch AMOLED Touchscreen + 5 Buttons',
      'Battery Life': 'Up to 13 days smartwatch / 20h GPS',
      GPS: 'Multi-band GNSS',
      'Water Rating': '5 ATM',
      Weight: '47g',
      Sensors: 'Elevate Gen4 HR, Pulse Ox, Altimeter',
    },
    tags: ['fitness', 'running', 'gps', 'battery-life', 'sports'],
    sellers: [
      {
        sellerName: 'StrideGear Pro (Sample)',
        price: 399,
        shipping: 'Free 2-day delivery',
        inStock: true,
        sellerRating: 4.9,
        dataSource: 'sample',
      },
      {
        sellerName: 'ActiveLife Store (Sample)',
        price: 429,
        shipping: 'Free shipping',
        inStock: true,
        sellerRating: 4.6,
        dataSource: 'sample',
      },
    ],
    priceHistory: buildPriceHistory(420, 0.1),
    reviews: [
      {
        authorName: 'Liam OConnor',
        rating: 5,
        title: 'Locks GPS in seconds, battery lasts nearly two weeks',
        comment:
          'Coming from an Apple Watch I charged daily, going 11 days between charges while running 40km a week is liberating. Physical buttons work great in rain.',
        verifiedPurchase: true,
        helpfulCount: 28,
      },
      {
        authorName: 'Sofia Rossi',
        rating: 4,
        title: 'Elite training insights, basic smartwatch apps',
        comment:
          'Best running metrics in its class. Just remember it is a sports watch first—you cannot reply to iMessages or install third-party productivity apps.',
        verifiedPurchase: true,
        helpfulCount: 14,
      },
    ],
  },
  {
    name: 'Apple Watch Series 10 (GPS, 46mm Aluminum)',
    slug: 'apple-watch-series-10-46mm',
    brand: 'Apple',
    categorySlug: 'smartwatches-wearables',
    description:
      'Ultra-thin wide-angle OLED smartwatch with sleep apnea notifications, ECG, depth/water temperature sensors, and fast 30-minute 80% charging.',
    currentPrice: 389,
    originalPrice: 429,
    images: [
      'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=900&q=80',
    ],
    specifications: {
      Display: '46mm Wide-Angle LTPO3 OLED',
      'Battery Life': '18 hours (36h Low Power)',
      'Fast Charge': '0 to 80% in 30 minutes',
      'Water Rating': '50m swimproof',
      Compatibility: 'iPhone only (iOS)',
    },
    tags: ['smartwatch', 'ios', 'health', 'everyday'],
    sellers: [
      {
        sellerName: 'Cupertino Authorized (Sample)',
        price: 389,
        shipping: 'Free delivery',
        inStock: true,
        sellerRating: 4.9,
        dataSource: 'sample',
      },
    ],
    priceHistory: buildPriceHistory(405, 0.09),
    reviews: [
      {
        authorName: 'Hannah Abbott',
        rating: 5,
        title: 'Noticeably thinner and charges while I shower',
        comment:
          'The bigger screen makes notifications effortless to read. Fast charging solves the 18-hour battery limitation for sleep tracking.',
        verifiedPurchase: true,
        helpfulCount: 20,
      },
      {
        authorName: 'Ben Carter',
        rating: 4,
        title: 'Polished daily companion, still needs daily charging',
        comment:
          'Seamless iPhone integration and accurate heart rate tracking. Still wish battery lasted 3+ days on trips.',
        verifiedPurchase: true,
        helpfulCount: 10,
      },
    ],
  },
  {
    name: 'Breville Barista Express Impress Espresso Machine',
    slug: 'breville-barista-express-impress',
    brand: 'Breville',
    categorySlug: 'home-kitchen',
    description:
      'Semi-automatic stainless steel espresso machine with integrated conical burr grinder, assisted lever tamping, and PID digital temperature control.',
    currentPrice: 699,
    originalPrice: 899,
    images: [
      'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=900&q=80',
    ],
    specifications: {
      Grinder: '25-setting integrated conical burr',
      Pressure: '15 bar Italian pump (9 bar extraction)',
      Heating: 'Thermocoil with PID temp control',
      'Water Tank': '2.0 Liters',
      Dimensions: '33 x 38 x 41 cm',
    },
    tags: ['coffee', 'espresso', 'kitchen', 'home-barista'],
    sellers: [
      {
        sellerName: 'CulinaryCraft Co (Sample)',
        price: 699,
        shipping: 'Free ground shipping',
        inStock: true,
        sellerRating: 4.8,
        dataSource: 'sample',
      },
      {
        sellerName: 'HomeBasics Depot (Sample)',
        price: 749,
        shipping: 'Free shipping',
        inStock: true,
        sellerRating: 4.5,
        dataSource: 'sample',
      },
    ],
    priceHistory: buildPriceHistory(760, 0.15),
    reviews: [
      {
        authorName: 'Marco Bellini',
        rating: 5,
        title: 'Cafe-quality lattes with zero countertop mess',
        comment:
          'The assisted tamper keeps coffee grounds off the counter and gives super consistent pucks. Paid for itself in 4 months of skipped coffee shop runs.',
        verifiedPurchase: true,
        helpfulCount: 37,
      },
      {
        authorName: 'Chloe Martin',
        rating: 4,
        title: 'Great workflow, steam wand takes 40 seconds',
        comment:
          'Single-boiler design means you wait briefly between pulling the shot and steaming milk, but microfoam quality is fantastic once heated.',
        verifiedPurchase: true,
        helpfulCount: 16,
      },
    ],
  },
  {
    name: 'Levoit Core 400S Smart True HEPA Air Purifier',
    slug: 'levoit-core-400s-air-purifier',
    brand: 'Levoit',
    categorySlug: 'home-kitchen',
    description:
      'Quiet 360-degree H13 True HEPA air purifier rated for rooms up to 403 sq ft (4.8x/hr) with laser PM2.5 dust sensor and smartphone scheduling.',
    currentPrice: 189,
    originalPrice: 219,
    images: [
      'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80',
    ],
    specifications: {
      Coverage: '403 sq ft (4.8 ACH) / 1,980 sq ft (1 ACH)',
      Filtration: '3-stage H13 True HEPA + Activated Carbon',
      'Noise Level': '24 - 52 dB',
      Sensors: 'Laser PM2.5 AirSight Plus',
      'Filter Cost': '~$49 every 6-12 months',
    },
    tags: ['allergies', 'home', 'smart-home', 'quiet'],
    sellers: [
      {
        sellerName: 'PureHome Direct (Sample)',
        price: 189,
        shipping: 'Free shipping',
        inStock: true,
        sellerRating: 4.7,
        dataSource: 'sample',
      },
    ],
    priceHistory: buildPriceHistory(199, 0.12),
    reviews: [
      {
        authorName: 'Nina Alvarez',
        rating: 5,
        title: 'Huge relief during allergy and wildfire smoke season',
        comment:
          'Auto mode ramps up immediately when cooking smoke hits the living room and drops back to whisper-quiet sleep mode at night.',
        verifiedPurchase: true,
        helpfulCount: 25,
      },
      {
        authorName: 'Derek Shaw',
        rating: 4,
        title: 'Effective purifier, replacement filters add recurring cost',
        comment:
          'Air quality noticeably fresher in our bedroom. Factor in ~$50 twice a year for genuine HEPA filter replacements.',
        verifiedPurchase: true,
        helpfulCount: 11,
      },
    ],
  },
  {
    name: 'Sony Alpha a6700 Mirrorless APS-C Camera (Body)',
    slug: 'sony-alpha-a6700-mirrorless-camera',
    brand: 'Sony',
    categorySlug: 'cameras-creator',
    description:
      '26MP Exmor R BSI APS-C mirrorless camera with AI subject-recognition autofocus, 5-axis in-body stabilization, and 4K 120p 10-bit 4:2:2 video.',
    currentPrice: 1398,
    originalPrice: 1498,
    images: [
      'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80',
    ],
    specifications: {
      Sensor: '26MP APS-C Exmor R CMOS',
      Video: '4K60 oversampled / 4K120 (cropped) 10-bit',
      Stabilization: '5-axis IBIS (5 stops)',
      Autofocus: '759-point AI Real-Time Tracking',
      'Card Slot': 'Single UHS-II SD',
      Weight: '493g',
    },
    tags: ['camera', 'youtube', 'photography', '4k-video', 'travel'],
    sellers: [
      {
        sellerName: 'FocusPro Camera (Sample)',
        price: 1398,
        shipping: 'Free insured shipping',
        inStock: true,
        sellerRating: 4.9,
        dataSource: 'sample',
      },
      {
        sellerName: 'Metro Electronics (Sample)',
        price: 1448,
        shipping: 'Free shipping',
        inStock: true,
        sellerRating: 4.6,
        dataSource: 'sample',
      },
    ],
    priceHistory: buildPriceHistory(1425, 0.07),
    reviews: [
      {
        authorName: 'Kai Nakamura',
        rating: 5,
        title: 'Sticky eye-AF and 10-bit video in a compact body',
        comment:
          'Upgraded from an a6400 and the deep grip, front dial, and IBIS make handheld shooting effortless. Autofocus locks onto moving subjects reliably.',
        verifiedPurchase: true,
        helpfulCount: 30,
      },
      {
        authorName: 'Maya Sterling',
        rating: 4,
        title: 'Near-perfect hybrid camera, single SD slot only',
        comment:
          'Image quality is stellar for travel and YouTube. Professionals shooting paid weddings may miss dual card slots and worry about 4K60 heat in summer sun.',
        verifiedPurchase: true,
        helpfulCount: 17,
      },
    ],
  },
  {
    name: 'LG UltraGear 27-inch OLED 240Hz QHD Gaming Monitor',
    slug: 'lg-ultragear-27-oled-240hz-qhd',
    brand: 'LG',
    categorySlug: 'monitors-gaming',
    description:
      '27-inch 2560x1440 OLED gaming monitor with 0.03ms GtG response time, 240Hz refresh rate, anti-glare low-reflection coating, and HDMI 2.1.',
    currentPrice: 649,
    originalPrice: 899,
    images: [
      'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=80',
    ],
    specifications: {
      Panel: '27-inch WOLED (2560x1440)',
      'Refresh Rate': '240Hz',
      'Response Time': '0.03ms GtG',
      Ports: '2x HDMI 2.1, 1x DisplayPort 1.4, USB Hub',
      HDR: 'HDR10 / 98.5% DCI-P3',
    },
    tags: ['gaming', 'oled', 'monitor', '240hz', 'esports'],
    sellers: [
      {
        sellerName: 'PixelArena Direct (Sample)',
        price: 649,
        shipping: 'Free 2-day delivery',
        inStock: true,
        sellerRating: 4.8,
        dataSource: 'sample',
      },
      {
        sellerName: 'TechDirect Outlet (Sample)',
        price: 699,
        shipping: 'Free shipping',
        inStock: true,
        sellerRating: 4.7,
        dataSource: 'sample',
      },
    ],
    priceHistory: buildPriceHistory(725, 0.16),
    reviews: [
      {
        authorName: 'Ethan Cole',
        rating: 5,
        title: 'Instant motion clarity and true OLED blacks',
        comment:
          'Coming from an IPS 144Hz monitor, the 0.03ms pixel response makes fast shooters look razor sharp with zero ghosting.',
        verifiedPurchase: true,
        helpfulCount: 24,
      },
      {
        authorName: 'Zoe Gallagher',
        rating: 4,
        title: 'Amazing for gaming, text fringing in spreadsheets',
        comment:
          'Games and movies look surreal. For 8 hours of pure Excel/text coding, subpixel layout shows slight color fringing unless scaled.',
        verifiedPurchase: true,
        helpfulCount: 15,
      },
    ],
  },
];
