import { resolveProductImages } from './productImageMap.js';

function slugifyCatalog(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildSamplePriceHistory(basePrice, days = 90) {
  const history = [];
  const now = Date.now();
  const stepDays = 10;
  for (let d = days; d >= 0; d -= stepDays) {
    const wave = Math.sin(d * 0.19) * 0.06 + Math.cos(d * 0.09) * 0.03;
    const price = Math.max(99, Math.round(basePrice * (1 + wave)));
    history.push({
      price,
      date: new Date(now - d * 24 * 60 * 60 * 1000),
      seller: 'TrustCart Sample Catalog',
      dataSource: 'sample',
    });
  }
  return history;
}

export const expandedSeedCategories = [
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
    description: 'Air purifiers, coffee makers, cookware, and smart home essentials.',
    icon: 'Home',
  },
  {
    name: 'Cameras & Creator Gear',
    slug: 'cameras-creator',
    description: 'Mirrorless cameras, action cams, tripods, and creator microphones.',
    icon: 'Camera',
  },
  {
    name: 'Monitors & Gaming',
    slug: 'monitors-gaming',
    description: 'OLED displays, gaming monitors, mechanical keyboards, and mice.',
    icon: 'Monitor',
  },
  {
    name: 'Electronics',
    slug: 'electronics',
    description: 'Smart TVs, tablets, power banks, networking gear, and smart devices.',
    icon: 'Cpu',
  },
  {
    name: 'Mobiles',
    slug: 'mobiles',
    description: '5G smartphones, flagship camera phones, and everyday budget phones.',
    icon: 'Smartphone',
  },
  {
    name: 'Laptops',
    slug: 'laptops',
    description: 'Student, business, thin-and-light, and high-performance Indian laptops.',
    icon: 'Laptop',
  },
  {
    name: 'Fashion',
    slug: 'fashion',
    description: 'Everyday apparel, ethnic wear, seasonal jackets, and travel outerwear.',
    icon: 'Shirt',
  },
  {
    name: "Men's Clothing",
    slug: 'mens-clothing',
    description: 'Cotton shirts, chinos, denim jeans, polos, and casual knitwear for men.',
    icon: 'Shirt',
  },
  {
    name: 'Shoes',
    slug: 'shoes',
    description: 'Running shoes, walking sneakers, formal leather shoes, and trail footwear.',
    icon: 'Footprints',
  },
  {
    name: 'Beauty',
    slug: 'beauty',
    description: 'Skincare serums, sunscreens, haircare, and daily grooming essentials.',
    icon: 'Sparkles',
  },
  {
    name: 'Accessories',
    slug: 'accessories',
    description: 'Backpacks, leather wallets, belts, sunglasses, and laptop sleeves.',
    icon: 'Briefcase',
  },
  {
    name: 'Sports & Fitness',
    slug: 'sports-fitness',
    description: 'Yoga mats, dumbbells, resistance bands, cycling helmets, and bottles.',
    icon: 'Dumbbell',
  },
  {
    name: 'Books & Stationery',
    slug: 'books-stationery',
    description: 'Productivity planners, fountain pens, notebooks, and desk organizers.',
    icon: 'BookOpen',
  },
];

const CATEGORY_CATALOG_SPECS = [
  {
    categorySlug: 'mobiles',
    count: 42,
    images: [
      'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=900&q=80',
    ],
    brands: ['Samsung', 'OnePlus', 'Xiaomi', 'Apple', 'Realme', 'Vivo', 'Nothing', 'iQOO', 'Motorola'],
    models: ['Galaxy S24', 'Nord 4', 'Redmi Note 14 Pro', 'iPhone 16', 'Narzo 70 Ultra'],
    variants: [
      { label: '128GB Obsidian Black', delta: 0 },
      { label: '256GB Titanium Silver', delta: 5000 },
      { label: '512GB Emerald Green', delta: 12000 },
    ],
    basePrices: [18999, 27999, 24499, 79900, 21999],
    tags: ['5g', 'smartphone', 'amoled', 'fast-charge'],
    buildSpecs: (brand, variant) => ({
      Display: '6.67-inch 120Hz AMOLED',
      Connectivity: 'Dual 5G, Wi-Fi 6, Bluetooth 5.3',
      Configuration: variant,
      Battery: '5000 mAh USB-C Fast Charging',
      Warranty: `1 Year ${brand} India Warranty`,
    }),
    buildDesc: (brand, model, variant) =>
      `${brand} ${model} (${variant}) smartphone featuring a bright 120Hz AMOLED panel, multi-lens camera system, and full-day 5G battery endurance.`,
  },
  {
    categorySlug: 'laptops',
    count: 35,
    images: [
      'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80',
    ],
    brands: ['HP', 'Dell', 'Lenovo', 'ASUS', 'Acer', 'MSI', 'Apple'],
    models: ['Pavilion Plus', 'Inspiron 14', 'IdeaPad Slim 5', 'VivoBook S15', 'Swift Go OLED'],
    variants: [
      { label: '16GB / 512GB SSD', delta: 0 },
      { label: '16GB / 1TB SSD', delta: 8000 },
      { label: '32GB / 1TB SSD', delta: 18000 },
    ],
    basePrices: [54990, 61990, 58490, 64990, 72990],
    tags: ['laptop', 'ultrabook', 'productivity', 'ssd'],
    buildSpecs: (brand, variant) => ({
      MemoryStorage: variant,
      Display: '14-inch Full HD+ Anti-Glare IPS',
      Ports: 'USB-C PD, HDMI, USB-A 3.2',
      Weight: '1.39 kg',
      Support: `${brand} Onsite Support India`,
    }),
    buildDesc: (brand, model, variant) =>
      `${brand} ${model} (${variant}) portable laptop engineered for multitasking, study, and hybrid work with fast NVMe storage and USB-C charging.`,
  },
  {
    categorySlug: 'electronics',
    count: 38,
    images: [
      'https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&w=900&q=80',
    ],
    brands: ['Samsung', 'LG', 'Sony', 'Anker', 'TP-Link', 'Belkin', 'Mi'],
    models: ['Smart Google TV 4K', 'USB-C PD Power Bank 20000mAh', 'Wi-Fi 6 Mesh Router', 'Android Tablet 11', 'GaN 65W Multi-Port Charger', 'Streaming Stick 4K'],
    variants: [
      { label: 'Standard Edition', delta: 0 },
      { label: 'Pro Edition', delta: 2500 },
      { label: 'Plus Pack', delta: 5500 },
    ],
    basePrices: [29990, 2999, 5499, 21999, 2499, 4499],
    tags: ['electronics', 'smart-device', 'usb-c'],
    buildSpecs: (brand, variant) => ({
      Edition: variant,
      Manufacturer: brand,
      PowerInput: '230V AC / USB-C PD (India Plug)',
      Warranty: '1 Year Manufacturer Warranty',
    }),
    buildDesc: (brand, model, variant) =>
      `${brand} ${model} (${variant}) built for reliable everyday home and desk connectivity with India-standard power compatibility.`,
  },
  {
    categorySlug: 'audio-headphones',
    count: 25,
    images: [
      'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=900&q=80',
    ],
    brands: ['Sony', 'boAt', 'JBL', 'Sennheiser', 'Audio-Technica'],
    models: ['Airdopes Studio TWS', 'Tune Over-Ear ANC', 'SoundBar Compact 120W', 'Momentum Travel Buds', 'Studio Monitor Headphones'],
    variants: [
      { label: 'Matte Black', delta: 0 },
      { label: 'Arctic White', delta: 300 },
      { label: 'Midnight Blue', delta: 500 },
    ],
    basePrices: [2499, 6999, 11499, 14999, 8999],
    tags: ['audio', 'bluetooth', 'headphones', 'speakers'],
    buildSpecs: (brand, variant) => ({
      Finish: variant,
      Connectivity: 'Bluetooth 5.3 & Wired Aux/USB-C',
      Drivers: '40mm Dynamic Acoustic Drivers',
      Brand: brand,
    }),
    buildDesc: (brand, model, variant) =>
      `${brand} ${model} (${variant}) tuned for balanced vocal clarity, crisp treble, and low-latency wireless playback.`,
  },
  {
    categorySlug: 'smartwatches-wearables',
    count: 20,
    images: [
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=900&q=80',
    ],
    brands: ['Noise', 'Fire-Boltt', 'Amazfit', 'Samsung', 'Garmin'],
    models: ['ColorFit Pulse AMOLED', 'GTR Mini GPS Watch', 'Active Sport Tracker', 'Classic Steel Smartwatch'],
    variants: [
      { label: '42mm Strap', delta: 0 },
      { label: '46mm Sport Edition', delta: 1200 },
    ],
    basePrices: [2999, 8999, 4499, 12999],
    tags: ['wearable', 'smartwatch', 'fitness', 'amoled'],
    buildSpecs: (brand, variant) => ({
      CaseSize: variant,
      WaterResistance: '5 ATM / IP68',
      Sensors: 'Optical Heart Rate, SpO2, Step Tracker',
      Brand: brand,
    }),
    buildDesc: (brand, model, variant) =>
      `${brand} ${model} (${variant}) wearable with always-on AMOLED display, daily activity tracking, and multi-day battery life.`,
  },
  {
    categorySlug: 'home-kitchen',
    count: 40,
    images: [
      'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1585515320310-259814833e62?auto=format&fit=crop&w=900&q=80',
    ],
    brands: ['Philips', 'Prestige', 'Bajaj', 'Havells', 'Crompton', 'Borosil', 'Milton'],
    models: ['Digital Air Fryer 4.5L', 'Stainless Steel Mixer Grinder 750W', 'Electric Kettle 1.5L', 'Non-Stick Cookware Set', 'HEPA Room Air Purifier', 'Induction Cooktop 2000W'],
    variants: [
      { label: 'Standard Model', delta: 0 },
      { label: 'Deluxe Steel', delta: 800 },
      { label: 'Family Pack', delta: 1500 },
    ],
    basePrices: [5999, 4299, 1499, 2899, 9999, 3199],
    tags: ['kitchen', 'home', 'appliances', 'cookware'],
    buildSpecs: (brand, variant) => ({
      Variant: variant,
      Voltage: '220-240V, 50Hz',
      Material: 'Food-Grade Stainless Steel / ABS',
      Brand: brand,
    }),
    buildDesc: (brand, model, variant) =>
      `${brand} ${model} (${variant}) designed for Indian kitchens with durable heat-safe materials and energy-efficient operation.`,
  },
  {
    categorySlug: 'cameras-creator',
    count: 18,
    images: [
      'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80',
    ],
    brands: ['Canon', 'Nikon', 'DJI', 'Rode', 'Boya', 'Manfrotto'],
    models: ['Creator Shotgun Mic', 'Aluminum Travel Tripod', '3-Axis Gimbal Stabilizer', '4K Action Camera', 'LED Bi-Color Video Light', 'Mirrorless Vlog Kit'],
    variants: [
      { label: 'Compact Kit', delta: 0 },
      { label: 'Creator Combo', delta: 3500 },
    ],
    basePrices: [4999, 3499, 11990, 18990, 3990, 62990],
    tags: ['camera', 'creator', 'youtube', 'photography'],
    buildSpecs: (brand, variant) => ({
      Bundle: variant,
      Mount: 'Standard 1/4-inch & Cold Shoe',
      Brand: brand,
    }),
    buildDesc: (brand, model, variant) =>
      `${brand} ${model} (${variant}) tailored for mobile filmmakers, photographers, and studio desktop setups.`,
  },
  {
    categorySlug: 'monitors-gaming',
    count: 24,
    images: [
      'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=80',
    ],
    brands: ['LG', 'Acer', 'BenQ', 'Logitech', 'Razer', 'Keychron'],
    models: ['27-inch IPS 165Hz Monitor', 'Wireless Mechanical Keyboard', 'Ergonomic Gaming Mouse', '32-inch 4K Creator Display', 'Extended Desk Mat'],
    variants: [
      { label: 'Black Edition', delta: 0 },
      { label: 'Pro Series', delta: 2200 },
    ],
    basePrices: [18999, 6499, 3999, 34990, 1199],
    tags: ['gaming', 'monitor', 'keyboard', 'peripherals'],
    buildSpecs: (brand, variant) => ({
      Edition: variant,
      Interface: 'DisplayPort / HDMI / USB-C',
      Brand: brand,
    }),
    buildDesc: (brand, model, variant) =>
      `${brand} ${model} (${variant}) delivering responsive low-latency input and color-accurate visual clarity for work and gaming.`,
  },
  {
    categorySlug: 'fashion',
    count: 38,
    images: [
      'https://images.unsplash.com/photo-1483985988635-7672835068c3?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=900&q=80',
    ],
    brands: ['Fabindia', 'W', 'Zara Basics', 'Marks & Spencer', 'H&M', 'Biba', 'Vero Moda'],
    models: ['Cotton Blend Kurta Set', 'Relaxed Linen Tunic', 'Lightweight Travel Trench', 'Pleated Midi Skirt', 'All-Weather Fleece Pullover'],
    variants: [
      { label: 'S / Olive', delta: 0 },
      { label: 'M / Ivory', delta: 0 },
      { label: 'L / Navy', delta: 100 },
    ],
    basePrices: [1899, 2199, 3499, 1799, 1599],
    tags: ['fashion', 'apparel', 'everyday-wear', 'cotton'],
    buildSpecs: (brand, variant) => ({
      SizeColor: variant,
      Fabric: 'Breathable Cotton Blend',
      Care: 'Gentle Machine Wash',
      Brand: brand,
    }),
    buildDesc: (brand, model, variant) =>
      `${brand} ${model} (${variant}) crafted with breathable weave suited for warm Indian climates and year-round layering.`,
  },
  {
    categorySlug: 'mens-clothing',
    count: 38,
    images: [
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=900&q=80',
    ],
    brands: ["Levi's", 'Allen Solly', 'Van Heusen', 'Peter England', 'US Polo Assn.', 'Raymond'],
    models: ['Oxford Cotton Casual Shirt', 'Stretch Tapered Chinos', 'Slim Straight Denim Jeans', 'Pique Collar Polo T-Shirt', 'Formal Non-Iron Trousers'],
    variants: [
      { label: 'Size M / Charcoal', delta: 0 },
      { label: 'Size L / Classic Blue', delta: 0 },
      { label: 'Size XL / Sand Beige', delta: 150 },
    ],
    basePrices: [1699, 1999, 2499, 1199, 2199],
    tags: ['mens-clothing', 'shirts', 'denim', 'chinos'],
    buildSpecs: (brand, variant) => ({
      SizeShade: variant,
      Fit: 'Regular / Tailored Fit',
      Material: '100% Combed Cotton / Stretch Twill',
      Brand: brand,
    }),
    buildDesc: (brand, model, variant) =>
      `${brand} ${model} (${variant}) tailored for crisp office and weekend comfort with pre-shrunk breathable fabric.`,
  },
  {
    categorySlug: 'shoes',
    count: 40,
    images: [
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1460353581641-37baddab0fa2?auto=format&fit=crop&w=900&q=80',
    ],
    brands: ['Nike', 'Adidas', 'Puma', 'Skechers', 'ASICS', 'Woodland', 'Bata'],
    models: ['Cushioned Road Running Shoes', 'Everyday Mesh Walking Sneakers', 'Court Classic Low Sneakers', 'All-Terrain Trail Shoes', 'Formal Derby Leather Shoes'],
    variants: [
      { label: 'UK 8 / Slate Grey', delta: 0 },
      { label: 'UK 9 / Core Black', delta: 0 },
      { label: 'UK 10 / White Accent', delta: 200 },
    ],
    basePrices: [4495, 3599, 3999, 5499, 3299],
    tags: ['shoes', 'footwear', 'running', 'sneakers'],
    buildSpecs: (brand, variant) => ({
      SizeColor: variant,
      Sole: 'High-Traction EVA / Rubber Outsole',
      Upper: 'Breathable Knit Mesh / Full-Grain Leather',
      Brand: brand,
    }),
    buildDesc: (brand, model, variant) =>
      `${brand} ${model} (${variant}) featuring cushioned midsole support and durable outsole grip for long daily wear.`,
  },
  {
    categorySlug: 'beauty',
    count: 40,
    images: [
      'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=900&q=80',
    ],
    brands: ['Minimalist', "L'Oreal Paris", 'Lakme', 'Cetaphil', 'Dot & Key', 'Mamaearth', 'Plum'],
    models: ['Niacinamide 10% Face Serum', 'SPF 50 PA++++ Matte Sunscreen', 'Gentle Hydrating Cleanser', 'Vitamin C Brightening Moisturizer', 'Repair Keratin Hair Mask'],
    variants: [
      { label: '30ml / 50g Pack', delta: 0 },
      { label: '100ml Value Size', delta: 350 },
      { label: 'Duo Routine Pack', delta: 650 },
    ],
    basePrices: [599, 499, 399, 549, 649],
    tags: ['beauty', 'skincare', 'sunscreen', 'daily-care'],
    buildSpecs: (brand, variant) => ({
      PackSize: variant,
      SkinType: 'Suitable for All Skin Types',
      Formulation: 'Dermatologically Tested',
      Brand: brand,
    }),
    buildDesc: (brand, model, variant) =>
      `${brand} ${model} (${variant}) formulated for humid weather absorption without heavy residue.`,
  },
  {
    categorySlug: 'accessories',
    count: 40,
    images: [
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1523779105320-d1cd346ff52b?auto=format&fit=crop&w=900&q=80',
    ],
    brands: ['Wildcraft', 'American Tourister', 'Fossil', 'Titan', 'Tommy Hilfiger', 'Mokobara'],
    models: ['Water-Resistant Laptop Backpack 28L', 'RFID Leather Bifold Wallet', 'Polarized UV400 Sunglasses', 'Neoprene 15.6-inch Laptop Sleeve', 'Reversible Formal Belt'],
    variants: [
      { label: 'Charcoal Black', delta: 0 },
      { label: 'Espresso Brown', delta: 200 },
      { label: 'Deep Navy', delta: 250 },
    ],
    basePrices: [2199, 1299, 1799, 899, 1199],
    tags: ['accessories', 'backpack', 'wallet', 'travel'],
    buildSpecs: (brand, variant) => ({
      Colorway: variant,
      Finish: 'Water-Repellent / Full-Grain',
      Brand: brand,
    }),
    buildDesc: (brand, model, variant) =>
      `${brand} ${model} (${variant}) built for daily commuting and organized travel protection.`,
  },
  {
    categorySlug: 'sports-fitness',
    count: 25,
    images: [
      'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=900&q=80',
    ],
    brands: ['Decathlon Domyos', 'Nivia', 'Yonex', 'Boldfit', 'Cosco'],
    models: ['TPE Anti-Slip Yoga Mat 6mm', 'Adjustable Cast Iron Dumbbell Pair', 'Graphite Badminton Racquet', 'Insulated Steel Sipper 1L', 'Resistance Loop Band Set'],
    variants: [
      { label: 'Standard Grade', delta: 0 },
      { label: 'Pro Training', delta: 600 },
    ],
    basePrices: [999, 2799, 1899, 799, 599],
    tags: ['sports', 'fitness', 'yoga', 'workout'],
    buildSpecs: (brand, variant) => ({
      Grade: variant,
      Usage: 'Home & Gym Training',
      Brand: brand,
    }),
    buildDesc: (brand, model, variant) =>
      `${brand} ${model} (${variant}) durable fitness gear crafted for consistent indoor and outdoor training.`,
  },
  {
    categorySlug: 'books-stationery',
    count: 25,
    images: [
      'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80',
    ],
    brands: ['Classmate', 'Parker', 'Moleskine', 'Casio', 'Lamy'],
    models: ['Hardcover Dotted Productivity Journal', 'Fine-Nib Stainless Fountain Pen', 'Scientific Graphing Calculator', 'Wooden Monitor Desk Organizer', 'Archival Fineliner Set'],
    variants: [
      { label: 'Single Unit', delta: 0 },
      { label: 'Gift Box Edition', delta: 450 },
    ],
    basePrices: [649, 1199, 1495, 1699, 499],
    tags: ['stationery', 'desk', 'productivity', 'journal'],
    buildSpecs: (brand, variant) => ({
      Packaging: variant,
      Brand: brand,
    }),
    buildDesc: (brand, model, variant) =>
      `${brand} ${model} (${variant}) for clean study desks, crisp writing, and everyday project planning.`,
  },
];

const AVAILABILITY_CYCLE = ['In Stock', 'In Stock', 'In Stock', 'Limited Stock', 'Out of Stock'];

/**
 * Generates exactly 488 strictly unique, non-duplicated INR sample products
 * across TrustCart's expanded multi-category catalog (paired with the 12 original flagship products = 500 total).
 */
export function buildAdditional488CatalogProducts() {
  const generated = [];
  const seenNames = new Set();
  const seenSlugs = new Set();

  for (const spec of CATEGORY_CATALOG_SPECS) {
    let createdInCat = 0;
    let cursor = 0;

    while (createdInCat < spec.count) {
      const brand = spec.brands[cursor % spec.brands.length];
      const modelIdx = Math.floor(cursor / spec.brands.length) % spec.models.length;
      const model = spec.models[modelIdx];
      const varIdx = Math.floor(cursor / (spec.brands.length * spec.models.length)) % spec.variants.length;
      const variant = spec.variants[varIdx];
      const seriesSuffix =
        cursor >= spec.brands.length * spec.models.length * spec.variants.length
          ? ` Gen ${Math.floor(cursor / (spec.brands.length * spec.models.length * spec.variants.length)) + 1}`
          : '';

      const name = `${brand} ${model}${seriesSuffix} — ${variant.label}`;
      const slug = slugifyCatalog(name);

      cursor += 1;
      if (seenNames.has(name) || seenSlugs.has(slug)) {
        continue;
      }

      seenNames.add(name);
      seenSlugs.add(slug);

      const base = spec.basePrices[modelIdx % spec.basePrices.length];
      const price = Math.max(199, base + variant.delta + ((createdInCat % 3) * 100));
      const availabilityStatus = AVAILABILITY_CYCLE[generated.length % AVAILABILITY_CYCLE.length];
      const inStock = availabilityStatus !== 'Out of Stock';

      generated.push({
        name,
        slug,
        brand,
        categorySlug: spec.categorySlug,
        description: spec.buildDesc(brand, model, variant.label),
        currentPrice: price,
        currency: 'INR',
        availabilityStatus,
        images: resolveProductImages({
          name,
          slug,
          brand,
          categorySlug: spec.categorySlug,
        }),
        specifications: spec.buildSpecs(brand, variant.label),
        tags: [...spec.tags, brand.toLowerCase()],
        averageRating: 0,
        reviewCount: 0,
        dataSource: 'sample',
        sellers: [
          {
            sellerName: 'TrustCart Sample Catalog',
            price,
            shipping: price >= 499 ? 'Free standard shipping' : '₹49 shipping',
            inStock,
            sellerRating: 4.5,
            dataSource: 'sample',
          },
        ],
        priceHistory: buildSamplePriceHistory(price, 90),
      });

      createdInCat += 1;
    }
  }

  if (generated.length !== 488) {
    throw new Error(`Expected 488 additional catalog products, generated ${generated.length}`);
  }

  return generated;
}
