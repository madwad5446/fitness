// Fit Journey recipe library: builds ~480 recipes from tested component templates and
// adds them to the hand-written RECIPES in data.js (total 500). Nutrition is calculated
// from the ingredient amounts below (USDA-style values), per serving.
(function () {
  "use strict";
  // ingredient: [display name, unit, cal, protein, carbs, fiber, fat] per 1 unit
  const I = {
    chix: ["boneless skinless chicken breast", "oz", 34, 6.4, 0, 0, 0.8],
    thigh: ["boneless skinless chicken thighs", "oz", 34, 5.6, 0, 0, 1.2],
    steak: ["sirloin or flank steak", "oz", 45, 6.2, 0, 0, 2],
    gbeef: ["90/10 ground beef", "oz", 50, 5.7, 0, 0, 2.8],
    pork: ["pork tenderloin", "oz", 34, 6, 0, 0, 1],
    chop: ["boneless pork chops", "oz", 45, 6, 0, 0, 2.2],
    gturk: ["93/7 ground turkey", "oz", 42, 5.3, 0, 0, 2.1],
    salmon: ["salmon fillets", "oz", 59, 5.7, 0, 0, 3.6],
    shrimp: ["large shrimp, peeled", "oz", 24, 5.7, 0, 0, 0.3],
    cod: ["cod fillets", "oz", 23, 5, 0, 0, 0.2],
    tilapia: ["tilapia fillets", "oz", 27, 5.7, 0, 0, 0.5],
    tofu: ["extra-firm tofu, pressed", "oz", 41, 4.4, 0.8, 0.3, 2.4],
    tempeh: ["tempeh", "oz", 54, 5.7, 2.7, 1.5, 3],
    chick: ["canned chickpeas, drained", "cup", 210, 12, 34, 10, 4],
    bbean: ["canned black beans, drained", "cup", 220, 14, 40, 15, 1],
    lentil: ["dry lentils", "cup", 680, 50, 115, 30, 2],
    halloumi: ["halloumi cheese", "oz", 90, 6.5, 0.5, 0, 7],
    egg: ["large eggs", "", 72, 6.3, 0.4, 0, 4.8],
    ewhite: ["liquid egg whites", "cup", 120, 26, 2, 0, 0],
    tsaus: ["turkey breakfast sausage", "oz", 45, 5.5, 0.5, 0, 2.5],
    bacon: ["bacon", "slices", 43, 3, 0.1, 0, 3.3],
    tbacon: ["turkey bacon", "slices", 30, 2, 0.5, 0, 2],
    ham: ["diced ham", "oz", 35, 5, 0.5, 0, 1.3],
    csaus: ["chicken sausage links", "", 170, 13, 3, 0, 11],
    wings: ["chicken wings (flats & drums)", "oz", 57, 5, 0, 0, 3.8],
    tuna: ["canned tuna in water, drained", "oz", 30, 6.5, 0, 0, 0.3],
    gyog: ["plain nonfat Greek yogurt", "cup", 130, 23, 9, 0, 0],
    cott: ["2% cottage cheese", "cup", 180, 24, 10, 0, 5],
    ppow: ["vanilla protein powder", "scoops", 120, 24, 3, 0, 1.5],
    vpow: ["plant-based protein powder", "scoops", 120, 22, 4, 2, 2],
    // vegetables
    broc: ["broccoli florets", "cup", 31, 2.6, 6, 2.4, 0.3],
    pep: ["bell peppers, sliced", "cup", 30, 1, 7, 2.5, 0.3],
    zuc: ["zucchini, sliced", "cup", 19, 1.4, 3.5, 1.1, 0.4],
    onion: ["onion, sliced", "cup", 64, 1.8, 15, 2.8, 0.2],
    mush: ["mushrooms, sliced", "cup", 15, 2.2, 2.3, 0.7, 0.2],
    spin: ["fresh spinach", "cup", 7, 0.9, 1.1, 0.7, 0.1],
    gbean: ["green beans, trimmed", "cup", 31, 1.8, 7, 2.7, 0.2],
    cauli: ["cauliflower florets", "cup", 27, 2, 5, 2, 0.3],
    asp: ["asparagus, trimmed", "cup", 27, 3, 5, 2.8, 0.2],
    slaw: ["coleslaw mix", "cup", 22, 1, 5, 2, 0.1],
    tom: ["tomatoes, diced", "cup", 32, 1.6, 7, 2.2, 0.4],
    ctom: ["cherry tomatoes", "cup", 27, 1.3, 5.8, 1.8, 0.3],
    cuke: ["cucumber, diced", "cup", 16, 0.7, 3.8, 0.5, 0.1],
    spud: ["sweet potato, cubed", "cup", 114, 2, 27, 4, 0.1],
    pot: ["baby potatoes, halved", "cup", 110, 3, 25, 2.5, 0.2],
    brus: ["Brussels sprouts, halved", "cup", 38, 3, 8, 3.3, 0.3],
    kale: ["chopped kale", "cup", 8, 0.7, 1.4, 0.6, 0.3],
    carrot: ["carrots, sliced", "cup", 52, 1.2, 12, 3.6, 0.3],
    corn: ["corn kernels", "cup", 132, 5, 29, 3.2, 1.8],
    peas: ["frozen peas", "cup", 118, 8, 21, 7.4, 0.6],
    snap: ["snap peas", "cup", 41, 2.8, 7.4, 2.6, 0.2],
    romaine: ["chopped romaine", "cup", 8, 0.6, 1.5, 1, 0.1],
    lettuce: ["butter lettuce leaves", "leaves", 2, 0.2, 0.3, 0.2, 0],
    jala: ["jalapeños", "", 4, 0.1, 0.9, 0.4, 0.1],
    avo: ["avocado", "", 240, 3, 13, 10, 22],
    celery: ["celery, diced", "cup", 16, 0.7, 3, 1.6, 0.2],
    // starches
    brice: ["cooked brown rice", "cup", 216, 5, 45, 3.5, 1.8],
    wrice: ["cooked jasmine rice", "cup", 205, 4.3, 45, 0.6, 0.4],
    quin: ["cooked quinoa", "cup", 222, 8, 39, 5, 3.6],
    crice: ["cauliflower rice", "cup", 25, 2, 5, 2, 0.3],
    pasta: ["whole wheat pasta (dry)", "oz", 100, 4, 21, 3, 0.5],
    zoodle: ["zucchini noodles", "cup", 19, 1.4, 3.5, 1.1, 0.4],
    ctort: ["corn tortillas", "", 55, 1.4, 11, 1.5, 0.7],
    ftort: ["low-carb flour tortillas", "", 70, 5, 18, 14, 3],
    bun: ["whole wheat buns", "", 140, 6, 24, 3, 2],
    oats: ["rolled oats", "cup", 300, 10, 54, 8, 5],
    pita: ["whole wheat pita", "", 170, 6, 35, 5, 1.7],
    naan: ["naan", "", 260, 9, 45, 2, 5],
    pcrumb: ["panko breadcrumbs", "cup", 440, 14, 80, 4, 5],
    almflour: ["almond flour", "cup", 640, 24, 24, 12, 56],
    // dairy, fats, sauces
    oil: ["olive oil", "tbsp", 120, 0, 0, 0, 14],
    butter: ["butter", "tbsp", 102, 0.1, 0, 0, 11.5],
    ched: ["shredded cheddar", "cup", 440, 28, 1.6, 0, 36],
    mozz: ["shredded mozzarella", "cup", 340, 24, 4, 0, 25],
    parm: ["grated Parmesan", "tbsp", 21, 2, 0.2, 0, 1.4],
    feta: ["crumbled feta", "cup", 400, 21, 6, 0, 32],
    cream: ["cream cheese", "oz", 99, 1.7, 1.6, 0, 9.8],
    milk: ["2% milk", "cup", 122, 8, 12, 0, 4.8],
    amilk: ["unsweetened almond milk", "cup", 30, 1, 1, 0.5, 2.5],
    coco: ["light coconut milk", "cup", 150, 1, 3, 0, 14],
    broth: ["low-sodium chicken broth", "cup", 15, 2, 1, 0, 0.5],
    vbroth: ["vegetable broth", "cup", 15, 0.5, 3, 0, 0],
    ctoms: ["canned crushed tomatoes", "cup", 82, 4, 18, 4.8, 0.7],
    marinara: ["marinara sauce", "cup", 140, 4, 20, 4, 4],
    salsa: ["salsa", "cup", 70, 3, 15, 4, 0.4],
    soy: ["low-sodium soy sauce", "tbsp", 9, 1, 1, 0, 0],
    teri: ["teriyaki sauce", "tbsp", 16, 1, 3, 0, 0],
    honey: ["honey", "tbsp", 64, 0, 17, 0, 0],
    maple: ["maple syrup", "tbsp", 52, 0, 13, 0, 0],
    bbq: ["BBQ sauce", "tbsp", 35, 0, 8.5, 0, 0],
    hot: ["Frank's hot sauce", "tbsp", 2, 0, 0.1, 0, 0],
    gochu: ["gochujang", "tbsp", 30, 1, 6, 0.5, 0.2],
    pb: ["peanut butter", "tbsp", 95, 3.5, 3.5, 1, 8],
    pesto: ["basil pesto", "tbsp", 75, 1.5, 1, 0.3, 7.5],
    curry: ["red curry paste", "tbsp", 15, 0.5, 2.5, 0.5, 0.5],
    tzat: ["tzatziki", "tbsp", 15, 0.8, 1, 0, 1],
    lmayo: ["light mayo", "tbsp", 35, 0, 1, 0, 3.5],
    dijon: ["Dijon mustard", "tbsp", 15, 1, 1, 0, 1],
    balsamic: ["balsamic vinegar", "tbsp", 14, 0, 2.7, 0, 0],
    sesoil: ["toasted sesame oil", "tbsp", 120, 0, 0, 0, 14],
    lemon: ["lemons (juice and zest)", "", 17, 0.6, 5.4, 1.6, 0.2],
    lime: ["limes (juice)", "", 11, 0.2, 3.7, 0.3, 0.1],
    garlic: ["garlic cloves, minced", "", 4, 0.2, 1, 0.1, 0],
    ginger: ["fresh ginger, grated", "tbsp", 5, 0.1, 1, 0.1, 0],
    beer: ["Wisconsin lager", "cup", 100, 1, 8, 0, 0],
    // breakfast / snack extras
    banana: ["bananas", "", 105, 1.3, 27, 3.1, 0.4],
    berries: ["mixed berries", "cup", 70, 1, 17, 5, 0.4],
    apple: ["apples, diced", "", 95, 0.5, 25, 4.4, 0.3],
    chia: ["chia seeds", "tbsp", 60, 2, 5, 4, 4],
    almond: ["almonds", "cup", 830, 30, 31, 17, 72],
    pbpow: ["powdered peanut butter", "tbsp", 30, 3, 2.5, 1, 1],
    choc: ["dark chocolate chips", "tbsp", 70, 1, 8, 1, 4.5],
    cocoa: ["unsweetened cocoa", "tbsp", 12, 1, 3, 2, 0.7],
    flax: ["ground flaxseed", "tbsp", 37, 1.3, 2, 1.9, 3],
    cinn: ["cinnamon", "tsp", 6, 0, 2, 1.3, 0],
    bpow: ["baking powder", "tsp", 2, 0, 1, 0, 0],
    hummus: ["hummus", "cup", 410, 19, 36, 15, 24],
    edam: ["shelled edamame", "cup", 190, 17, 14, 8, 8],
    dturk: ["sliced deli turkey", "oz", 30, 5, 1, 0, 0.5],
    stick: ["string cheese sticks", "", 80, 7, 1, 0, 6],
    pickle: ["dill pickle spears", "", 5, 0, 1, 0.4, 0],
  };

  // seasonings with no meaningful calories are listed as text only
  const FLAV = {
    lemon: { n: "Lemon Herb", keto: 1, ing: [["lemon", 0.25], ["garlic", 1], ["oil", 0.5]], season: "1 tsp dried oregano, 1/2 tsp thyme, salt and pepper", veg: "asp" },
    garpar: { n: "Garlic Parmesan", keto: 1, ing: [["garlic", 1], ["parm", 1], ["butter", 0.5]], season: "1 tsp Italian seasoning, salt and pepper", veg: "broc" },
    cajun: { n: "Cajun", keto: 1, ing: [["oil", 0.5]], season: "2 tsp Cajun seasoning and 1/2 tsp smoked paprika", veg: "pep" },
    fajita: { n: "Fajita", keto: 1, ing: [["lime", 0.25], ["oil", 0.5]], season: "2 tsp chili powder, 1 tsp cumin, 1/2 tsp garlic powder", veg: "pep" },
    chipotle: { n: "Chipotle Lime", keto: 1, ing: [["lime", 0.25], ["oil", 0.5]], season: "1 tsp chipotle chili powder, 1 tsp cumin, salt", veg: "pep" },
    greek: { n: "Greek", keto: 1, ing: [["lemon", 0.25], ["oil", 0.5], ["tzat", 2]], season: "1 tsp oregano, 1/2 tsp garlic powder, salt and pepper", veg: "zuc" },
    italian: { n: "Italian Herb", keto: 1, ing: [["oil", 0.5], ["garlic", 1]], season: "2 tsp Italian seasoning, red pepper flakes", veg: "zuc" },
    buffalo: { n: "Buffalo", keto: 1, ing: [["hot", 1.5], ["butter", 0.5]], season: "1/2 tsp garlic powder", veg: "celery" },
    bbq: { n: "BBQ", keto: 0, ing: [["bbq", 2]], season: "1 tsp smoked paprika, 1/2 tsp garlic powder", veg: "slaw" },
    honeyg: { n: "Honey Garlic", keto: 0, ing: [["honey", 1], ["soy", 1], ["garlic", 1]], season: "pinch of red pepper flakes", veg: "broc" },
    teri: { n: "Teriyaki", keto: 0, ing: [["teri", 2]], season: "sesame seeds and sliced green onion", veg: "broc" },
    korean: { n: "Korean Gochujang", keto: 0, ing: [["gochu", 1], ["soy", 0.5], ["honey", 0.5], ["sesoil", 0.25]], season: "sesame seeds and green onion", veg: "snap" },
    thai: { n: "Thai Peanut", keto: 0, ing: [["pb", 1], ["soy", 0.5], ["lime", 0.25], ["honey", 0.25]], season: "sriracha to taste and chopped cilantro", veg: "pep" },
    curry: { n: "Coconut Curry", keto: 1, ing: [["curry", 0.5], ["coco", 0.25]], season: "1 tsp curry powder, fresh cilantro", veg: "cauli" },
    jerk: { n: "Jamaican Jerk", keto: 1, ing: [["lime", 0.25], ["oil", 0.5]], season: "2 tsp jerk seasoning, 1/2 tsp allspice", veg: "pep" },
    pesto: { n: "Pesto", keto: 1, ing: [["pesto", 1]], season: "salt and pepper", veg: "ctom" },
    balsamic: { n: "Balsamic", keto: 0, ing: [["balsamic", 1], ["oil", 0.5], ["garlic", 1]], season: "1 tsp dried basil", veg: "brus" },
    hmust: { n: "Honey Mustard", keto: 0, ing: [["dijon", 1], ["honey", 0.5]], season: "1/2 tsp garlic powder", veg: "gbean" },
    sesame: { n: "Sesame Ginger", keto: 1, ing: [["soy", 1], ["ginger", 0.5], ["sesoil", 0.25]], season: "sesame seeds", veg: "snap" },
    smoky: { n: "Smoky Paprika", keto: 1, ing: [["oil", 0.5]], season: "2 tsp smoked paprika, 1 tsp garlic powder, 1/2 tsp onion powder", veg: "gbean" },
    taco: { n: "Taco-Spiced", keto: 1, ing: [["oil", 0.25]], season: "1 tbsp taco seasoning", veg: "pep" },
    brat: { n: "Wisconsin Beer & Mustard", keto: 0, ing: [["beer", 0.25], ["dijon", 0.5]], season: "1 tsp caraway seeds, pepper", veg: "onion" },
  };

  // proteins: k=ingredient, oz per serving (or qty), cat=filter, how cooked per method
  const PRO = {
    chix: { n: "Chicken", k: "chix", q: 6, cat: "Chicken", done: "165°F", t: { "Air Fryer": "380°F for 18-20 min, flipping halfway", Oven: "425°F for 20-22 min", Blackstone: "medium-high, 5-6 min per side", Grill: "medium-high, 6-7 min per side", Stovetop: "medium-high skillet, 6-7 min per side", Smoker: "250°F for about 1.5 hours" } },
    thigh: { n: "Chicken Thighs", k: "thigh", q: 6, cat: "Chicken", done: "175°F", t: { "Air Fryer": "380°F for 20-22 min, flipping halfway", Oven: "425°F for 25 min", Blackstone: "medium-high, 5-6 min per side", Grill: "medium-high, 6-7 min per side", Stovetop: "medium-high skillet, 6 min per side", Smoker: "275°F for about 1.5 hours" } },
    steak: { n: "Steak", k: "steak", q: 5, cat: "Beef", done: "135°F for medium-rare (145°F medium)", t: { "Air Fryer": "400°F for 10-14 min", Oven: "broil 4-5 min per side", Blackstone: "high heat, 3-4 min per side", Grill: "high heat, 4-5 min per side", Stovetop: "screaming-hot cast iron, 3-4 min per side", Smoker: "225°F to 120°F, then sear" } },
    pork: { n: "Pork Tenderloin", k: "pork", q: 5, cat: "Pork", done: "145°F, then rest 5 min", t: { "Air Fryer": "400°F for 20-24 min", Oven: "425°F for 20-25 min", Blackstone: "sliced into 1-inch medallions, 3-4 min per side", Grill: "medium-high, 15-20 min turning every 5 min", Stovetop: "sliced into medallions, 3-4 min per side", Smoker: "250°F for about 2 hours" } },
    chop: { n: "Pork Chops", k: "chop", q: 5, cat: "Pork", done: "145°F, then rest 5 min", t: { "Air Fryer": "380°F for 12-14 min", Oven: "400°F for 15-18 min", Blackstone: "medium-high, 4-5 min per side", Grill: "medium-high, 5-6 min per side", Stovetop: "medium-high, 4-5 min per side" } },
    salmon: { n: "Salmon", k: "salmon", q: 5, cat: "Fish & Seafood", done: "145°F (it flakes easily)", t: { "Air Fryer": "390°F for 9-11 min", Oven: "400°F for 12-14 min", Blackstone: "medium-high, skin side down 4 min, flip 2-3 min", Grill: "medium, skin side down 6-8 min, flip 2 min", Stovetop: "medium-high, 4 min per side", Smoker: "225°F for about 1 hour" } },
    shrimp: { n: "Shrimp", k: "shrimp", q: 5, cat: "Fish & Seafood", done: "pink and opaque", t: { "Air Fryer": "400°F for 6-8 min", Oven: "425°F for 8-10 min", Blackstone: "high heat, 2 min per side", Grill: "high heat, 2 min per side on skewers", Stovetop: "medium-high, 2 min per side" } },
    cod: { n: "Cod", k: "cod", q: 6, cat: "Fish & Seafood", done: "145°F (flakes easily)", t: { "Air Fryer": "390°F for 9-10 min", Oven: "400°F for 12-15 min", Blackstone: "medium-high on an oiled griddle, 3-4 min per side", Grill: "medium in a grill basket, 4-5 min per side", Stovetop: "medium-high, 3-4 min per side" } },
    tilapia: { n: "Tilapia", k: "tilapia", q: 6, cat: "Fish & Seafood", done: "145°F (flakes easily)", t: { "Air Fryer": "390°F for 8-10 min", Oven: "400°F for 10-12 min", Blackstone: "medium-high, 3 min per side", Grill: "medium in a grill basket, 3-4 min per side", Stovetop: "medium-high, 3 min per side" } },
    tofu: { n: "Tofu", k: "tofu", q: 6, cat: "Vegan", vegan: 1, done: "golden and crisp", t: { "Air Fryer": "400°F for 15 min, shaking twice", Oven: "425°F for 25 min, flipping once", Blackstone: "medium-high, 3 min per side until golden", Grill: "medium-high, 4 min per side (slabs)", Stovetop: "medium-high, 8-10 min turning often" } },
    tempeh: { n: "Tempeh", k: "tempeh", q: 4, cat: "Vegan", vegan: 1, done: "browned", t: { "Air Fryer": "380°F for 12 min", Oven: "400°F for 20 min", Blackstone: "medium, 4 min per side", Grill: "medium, 4 min per side", Stovetop: "medium, 4 min per side" } },
    chick: { n: "Chickpea", k: "chick", q: 0.75, cat: "Vegan", vegan: 1, done: "crisp outside", t: { "Air Fryer": "390°F for 15 min, shaking twice", Oven: "425°F for 25 min", Blackstone: "medium-high, 6-8 min tossing often", Stovetop: "medium-high, 6-8 min stirring", Grill: "in a grill basket, 10 min" } },
    halloumi: { n: "Halloumi", k: "halloumi", q: 3, cat: "Vegetarian", veg: 1, done: "golden grill marks", t: { "Air Fryer": "400°F for 8 min", Oven: "broil 3 min per side", Blackstone: "medium-high, 2 min per side", Grill: "medium-high, 2 min per side", Stovetop: "medium, 2 min per side" } },
  };
  const GROUND = {
    gturk: { n: "Turkey", k: "gturk", q: 5, cat: "Turkey" },
    gbeef: { n: "Beef", k: "gbeef", q: 5, cat: "Beef" },
    chix: { n: "Chicken", k: "chix", q: 5, cat: "Chicken" },
    bbean: { n: "Black Bean", k: "bbean", q: 0.75, cat: "Vegan", vegan: 1 },
    lentil: { n: "Lentil", k: "lentil", q: 0.25, cat: "Vegan", vegan: 1 },
    pork: { n: "Pulled Pork", k: "pork", q: 5, cat: "Pork" },
    tofu: { n: "Tofu", k: "tofu", q: 6, cat: "Vegan", vegan: 1 },
  };

  const out = [];
  const seen = new Set();
  function add(r) {
    if (seen.has(r.name)) return;
    seen.add(r.name);
    // nutrition per serving
    let cal = 0, p = 0, c = 0, f = 0;
    r.ing.forEach(([k, q]) => { const x = I[k]; cal += x[2] * q; p += x[3] * q; c += x[4] * q; f += x[5] * q; });
    r.cal = Math.round(cal / 5) * 5; r.p = Math.round(p); r.nc = Math.max(0, Math.round(c - f));
    r.keto = r.keto !== false && r.nc <= 12 && !r.ing.some(([k]) => ["honey", "maple", "bbq", "teri", "banana", "oats", "brice", "wrice", "quin", "pasta", "ctort", "bun", "pita", "naan", "pot", "spud", "corn", "beer"].includes(k));
    r.serv = r.serv || 4;
    r.m = [r.method];
    out.push(r);
  }
  const fmtQ = (n) => {
    const w = Math.floor(n + 1e-9), fr = n - w;
    const map = [[0, ""], [0.125, "1/8"], [0.25, "1/4"], [0.33, "1/3"], [0.5, "1/2"], [0.67, "2/3"], [0.75, "3/4"], [1, ""]];
    let best = map[0], bd = 9;
    map.forEach((m) => { const d = Math.abs(fr - m[0]); if (d < bd) { bd = d; best = m; } });
    const whole = best[0] === 1 ? w + 1 : w;
    return (whole ? whole + (best[1] ? " " : "") : "") + best[1] || "0";
  };
  // human ingredient lines for the whole recipe
  function lines(r) {
    return r.ing.map(([k, q]) => {
      const x = I[k], tot = q * r.serv;
      let amt;
      if (x[1] === "oz" && tot >= 16) amt = fmtQ(tot / 16) + " lb";
      else if (x[1] === "oz") amt = fmtQ(tot) + " oz";
      else if (x[1] === "tbsp" && tot >= 4) amt = fmtQ(tot / 16) + " cup";
      else amt = fmtQ(tot) + (x[1] ? " " + x[1] : "");
      return amt + " " + x[0];
    }).concat(r.extra ? [r.extra] : []);
  }

  const METH_MAIN = ["Air Fryer", "Oven", "Blackstone", "Grill", "Stovetop"];
  const mWord = { "Air Fryer": "Air Fryer", Oven: "Sheet Pan", Blackstone: "Blackstone", Grill: "Grilled", Stovetop: "Skillet", Smoker: "Smoked" };
  const prep = (pr, fl) => "Pat the " + pr.n.toLowerCase() + " dry and toss with " + FLAV[fl].season + (FLAV[fl].ing.length ? " and the " + FLAV[fl].ing.map(([k]) => I[k][0].replace(/,.*$/, "")).join(", ") : "") + ".";

  // ---------- T1: protein + vegetables ----------
  const T1 = [
    ["chix", "lemon"], ["chix", "garpar"], ["chix", "cajun"], ["chix", "fajita"], ["chix", "greek"], ["chix", "bbq"], ["chix", "honeyg"], ["chix", "jerk"], ["chix", "pesto"], ["chix", "balsamic"], ["chix", "hmust"], ["chix", "italian"], ["chix", "smoky"], ["chix", "buffalo"],
    ["thigh", "teri"], ["thigh", "korean"], ["thigh", "lemon"], ["thigh", "jerk"], ["thigh", "bbq"], ["thigh", "greek"], ["thigh", "smoky"], ["thigh", "honeyg"], ["thigh", "chipotle"],
    ["steak", "chipotle"], ["steak", "garpar"], ["steak", "italian"], ["steak", "korean"], ["steak", "fajita"], ["steak", "balsamic"], ["steak", "smoky"],
    ["pork", "hmust"], ["pork", "smoky"], ["pork", "jerk"], ["pork", "honeyg"], ["pork", "balsamic"], ["pork", "brat"], ["chop", "garpar"], ["chop", "bbq"], ["chop", "cajun"], ["chop", "hmust"], ["chop", "italian"],
    ["salmon", "lemon"], ["salmon", "teri"], ["salmon", "cajun"], ["salmon", "pesto"], ["salmon", "honeyg"], ["salmon", "sesame"], ["salmon", "chipotle"], ["salmon", "greek"],
    ["shrimp", "cajun"], ["shrimp", "garpar"], ["shrimp", "chipotle"], ["shrimp", "jerk"], ["shrimp", "thai"], ["shrimp", "lemon"], ["shrimp", "sesame"],
    ["cod", "lemon"], ["cod", "cajun"], ["cod", "garpar"], ["tilapia", "chipotle"], ["tilapia", "lemon"], ["tilapia", "greek"],
    ["tofu", "sesame"], ["tofu", "korean"], ["tofu", "thai"], ["tofu", "curry"], ["tofu", "bbq"], ["tempeh", "teri"], ["tempeh", "bbq"], ["tempeh", "jerk"],
    ["chick", "smoky"], ["chick", "curry"], ["chick", "greek"], ["halloumi", "greek"], ["halloumi", "lemon"], ["halloumi", "balsamic"],
  ];
  let mi = 0;
  T1.forEach(([pk, fk]) => {
    const pr = PRO[pk], fl = FLAV[fk];
    // two methods per pairing, rotating
    for (let j = 0; j < 2; j++) {
      const method = METH_MAIN[(mi++) % METH_MAIN.length];
      if (!pr.t[method]) continue;
      const v = fl.veg, starch = fl.keto ? null : (j ? "brice" : "pot");
      const ing = [[pr.k, pr.q], ...fl.ing, [v, 1.5], ["oil", 0.5]];
      if (starch) ing.push([starch, starch === "pot" ? 0.75 : 0.5]);
      const r = {
        name: mWord[method] + " " + fl.n + " " + pr.n + " with " + I[v][0].replace(/,.*$/, "").replace(/^(fresh |chopped )/, "").replace(/\b\w/g, (c) => c.toUpperCase()) + (starch ? (starch === "pot" ? " and Potatoes" : " and Brown Rice") : ""),
        method, meal: ["Lunch", "Dinner"], pro: pr.cat, vegan: !!pr.vegan, veg: !!(pr.vegan || pr.veg), keto: !!fl.keto, ing, serv: 4,
        time: method === "Oven" ? "35 min" : method === "Grill" ? "30 min" : "25 min",
      };
      r.steps = [
        prep(pr, fk),
        "Toss the " + I[v][0].replace(/,.*$/, "") + (starch === "pot" ? " and potatoes" : "") + " with the oil, salt and pepper.",
        method === "Air Fryer" ? "Air fry the vegetables at 400°F for 8-10 min, then cook the " + pr.n.toLowerCase() + " at " + pr.t[method] + "." :
        method === "Oven" ? "Spread everything on a lined sheet pan and roast at " + pr.t[method].replace(/^\d+°F for /, "425°F for ") + ", until the " + pr.n.toLowerCase() + " reaches " + pr.done + "." :
        method === "Blackstone" ? "Heat the griddle. Cook the vegetables on one side 6-8 min while the " + pr.n.toLowerCase() + " cooks on the other, " + pr.t[method] + "." :
        method === "Grill" ? "Grill the " + pr.n.toLowerCase() + " over " + pr.t[method] + ", and the vegetables in a grill basket 8-10 min." :
        "Cook the " + pr.n.toLowerCase() + " in a " + pr.t[method] + ". Remove, then sauté the vegetables 5-6 min in the same pan.",
        "Cook to " + pr.done + ". Rest 3-5 min, slice and serve" + (starch === "brice" ? " over the rice" : "") + ".",
      ];
      add(r);
    }
  });

  // ---------- T2: bowls ----------
  const BOWL = [["chix", "teri"], ["chix", "fajita"], ["chix", "greek"], ["chix", "korean"], ["chix", "chipotle"], ["chix", "thai"], ["chix", "curry"], ["thigh", "sesame"], ["thigh", "jerk"],
    ["steak", "korean"], ["steak", "fajita"], ["salmon", "teri"], ["salmon", "sesame"], ["shrimp", "cajun"], ["shrimp", "chipotle"], ["shrimp", "teri"], ["tofu", "teri"], ["tofu", "korean"], ["tofu", "thai"], ["tempeh", "sesame"], ["chick", "greek"], ["chick", "curry"], ["halloumi", "greek"], ["pork", "jerk"], ["pork", "teri"]];
  BOWL.forEach(([pk, fk], i) => {
    const pr = PRO[pk], fl = FLAV[fk];
    const methods = ["Blackstone", "Stovetop", "Air Fryer", "Grill"];
    const method = methods[i % 4];
    const base = fl.keto && i % 2 ? "crice" : ["brice", "quin", "wrice"][i % 3];
    const ing = [[pr.k, pr.q], ...fl.ing, [base, base === "crice" ? 1 : 0.75], [fl.veg, 1], ["cuke", 0.5], ["oil", 0.25]];
    add({
      name: fl.n + " " + pr.n + " " + (base === "crice" ? "Cauliflower Rice" : base === "quin" ? "Quinoa" : "Rice") + " Bowls" + (method === "Blackstone" ? " (Blackstone)" : method === "Air Fryer" ? " (Air Fryer)" : method === "Grill" ? " (Grilled)" : ""),
      method, meal: ["Lunch", "Dinner"], pro: pr.cat, vegan: !!pr.vegan, veg: !!(pr.vegan || pr.veg), keto: base === "crice" && !!fl.keto, ing, serv: 4, time: "30 min",
      steps: [prep(pr, fk), "Cook the " + pr.n.toLowerCase() + ": " + (pr.t[method] || pr.t.Stovetop) + ", to " + pr.done + ".", "Warm the " + I[base][0] + " and cook the " + I[fl.veg][0].replace(/,.*$/, "") + " 4-5 min.", "Build bowls: base, vegetables, sliced " + pr.n.toLowerCase() + ", diced cucumber. Spoon any pan sauce over the top."],
    });
  });

  // ---------- T3: tacos / lettuce wraps ----------
  const TACO = [["chix", "fajita"], ["chix", "chipotle"], ["steak", "fajita"], ["steak", "chipotle"], ["shrimp", "cajun"], ["shrimp", "chipotle"], ["cod", "chipotle"], ["tilapia", "cajun"], ["salmon", "jerk"], ["tofu", "chipotle"], ["chick", "smoky"], ["pork", "jerk"], ["thigh", "korean"], ["chix", "bbq"], ["halloumi", "chipotle"]];
  TACO.forEach(([pk, fk], i) => {
    const pr = PRO[pk], fl = FLAV[fk];
    const method = ["Blackstone", "Grill", "Stovetop", "Air Fryer"][i % 4];
    [0, 1].forEach((lw) => {
      if (lw && !fl.keto) return;
      const ing = [[pr.k, pr.q], ...fl.ing, lw ? ["lettuce", 3] : ["ctort", 2], ["slaw", 0.5], ["salsa", 0.125], ["avo", 0.125]];
      add({
        name: fl.n + " " + pr.n + (lw ? " Lettuce Wrap Tacos" : " Tacos") + " (" + method + ")",
        method, meal: ["Lunch", "Dinner"], pro: pr.cat, vegan: !!pr.vegan, veg: !!(pr.vegan || pr.veg), keto: !!lw, ing, serv: 4, time: "25 min",
        steps: [prep(pr, fk), "Cook the " + pr.n.toLowerCase() + ": " + (pr.t[method] || pr.t.Stovetop) + ", to " + pr.done + ". Slice or flake.", lw ? "Wash and dry butter lettuce leaves as shells." : "Warm the corn tortillas 30 sec per side.", "Fill with the " + pr.n.toLowerCase() + ", slaw, salsa and sliced avocado. Squeeze lime over the top."],
      });
    });
  });

  // ---------- T4: stir-fry ----------
  const STIR = [["chix", "teri"], ["chix", "sesame"], ["chix", "honeyg"], ["chix", "thai"], ["steak", "sesame"], ["steak", "korean"], ["steak", "honeyg"], ["shrimp", "sesame"], ["shrimp", "honeyg"], ["pork", "sesame"], ["tofu", "sesame"], ["tofu", "honeyg"], ["tempeh", "thai"], ["thigh", "teri"], ["chix", "curry"], ["shrimp", "curry"], ["tofu", "curry"]];
  STIR.forEach(([pk, fk], i) => {
    const pr = PRO[pk], fl = FLAV[fk];
    const method = i % 2 ? "Blackstone" : "Stovetop";
    const isCurry = fk === "curry";
    const ing = [[pr.k, pr.q], ...fl.ing, ["broc", 1], ["pep", 0.75], ["snap", 0.5], ["oil", 0.5], ...(isCurry ? [["coco", 0.25]] : []), ...(fl.keto ? [["crice", 1]] : [["brice", 0.5]])];
    add({
      name: fl.n + " " + pr.n + (isCurry ? "" : " Stir-Fry") + (method === "Blackstone" ? " (Blackstone)" : ""),
      method, meal: ["Lunch", "Dinner"], pro: pr.cat, vegan: !!pr.vegan, veg: !!pr.vegan, keto: !!fl.keto, ing, serv: 4, time: "25 min",
      steps: ["Cut the " + pr.n.toLowerCase() + " into bite-size pieces and season lightly.", (method === "Blackstone" ? "On a hot griddle" : "In a hot wok or large skillet") + ", cook the " + pr.n.toLowerCase() + " in half the oil until " + pr.done + ". Set aside.", "Stir-fry the broccoli, peppers and snap peas 4-5 min until crisp-tender.", isCurry ? "Stir in the curry paste and coconut milk, simmer 3 min, return the " + pr.n.toLowerCase() + "." : "Return the " + pr.n.toLowerCase() + ", add the sauce ingredients and toss 1 min.", "Serve over " + (fl.keto ? "cauliflower rice" : "brown rice") + "."],
    });
  });

  // ---------- T5: salads ----------
  const SAL = [["chix", "greek"], ["chix", "buffalo"], ["chix", "lemon"], ["chix", "balsamic"], ["chix", "chipotle"], ["steak", "balsamic"], ["steak", "chipotle"], ["salmon", "lemon"], ["salmon", "greek"], ["shrimp", "cajun"], ["shrimp", "lemon"], ["tofu", "sesame"], ["chick", "greek"], ["halloumi", "balsamic"], ["thigh", "jerk"]];
  SAL.forEach(([pk, fk], i) => {
    const pr = PRO[pk], fl = FLAV[fk];
    const method = ["Grill", "Air Fryer", "Stovetop", "Blackstone"][i % 4];
    const ing = [[pr.k, pr.q], ...fl.ing, ["romaine", 2.5], ["ctom", 0.5], ["cuke", 0.5], ["oil", 0.5], ...(fk === "greek" ? [["feta", 0.06]] : []), ...(fk === "buffalo" ? [["celery", 0.25]] : [])];
    add({
      name: (method === "Grill" ? "Grilled " : method === "Air Fryer" ? "Air Fryer " : method === "Blackstone" ? "Blackstone " : "") + fl.n + " " + pr.n + " Salad",
      method, meal: ["Lunch", "Dinner"], pro: pr.cat, vegan: !!pr.vegan, veg: !!(pr.vegan || pr.veg), keto: !!fl.keto, ing, serv: 4, time: "25 min",
      steps: [prep(pr, fk), "Cook the " + pr.n.toLowerCase() + ": " + (pr.t[method] || pr.t.Stovetop) + ", to " + pr.done + ". Rest and slice.", "Toss the romaine, tomatoes and cucumber with the olive oil, a squeeze of lemon, salt and pepper.", "Top with the " + pr.n.toLowerCase() + (fk === "greek" ? " and feta" : "") + "."],
    });
  });

  // ---------- T6: skewers ----------
  const SKEW = [["chix", "greek"], ["chix", "teri"], ["chix", "jerk"], ["chix", "lemon"], ["steak", "italian"], ["steak", "korean"], ["shrimp", "garpar"], ["shrimp", "jerk"], ["salmon", "teri"], ["pork", "honeyg"], ["tofu", "teri"], ["halloumi", "greek"], ["thigh", "chipotle"]];
  SKEW.forEach(([pk, fk], i) => {
    const pr = PRO[pk], fl = FLAV[fk];
    const method = ["Grill", "Air Fryer", "Oven"][i % 3];
    const ing = [[pr.k, pr.q], ...fl.ing, ["pep", 0.75], ["onion", 0.5], ["zuc", 0.5], ["oil", 0.25]];
    add({
      name: fl.n + " " + pr.n + " Kabobs" + (method === "Grill" ? "" : " (" + method + ")"),
      method, meal: ["Dinner", "Appetizer"], pro: pr.cat, vegan: !!pr.vegan, veg: !!(pr.vegan || pr.veg), keto: !!fl.keto, ing, serv: 4, time: "35 min",
      steps: ["Cut the " + pr.n.toLowerCase() + " and vegetables into 1-inch pieces. Soak wooden skewers 20 min.", prep(pr, fk), "Thread onto skewers, alternating with peppers, onion and zucchini.", method === "Grill" ? "Grill over medium-high 10-12 min, turning every few minutes." : method === "Air Fryer" ? "Air fry at 390°F for 10-12 min, turning once." : "Bake on a rack at 425°F for 15-18 min, turning once.", "Cook to " + pr.done + "."],
    });
  });

  // ---------- T7: chili / stew / soup (slow cooker, instant pot, stovetop) ----------
  const SOUP = [
    ["gturk", "Turkey Chili", ["ctoms", 0.75], ["bbean", 0.25], ["onion", 0.25], ["pep", 0.5], "2 tbsp chili powder, 1 tbsp cumin"],
    ["gbeef", "Classic Beef Chili", ["ctoms", 0.75], ["bbean", 0.25], ["onion", 0.25], ["pep", 0.25], "2 tbsp chili powder, 1 tbsp cumin, 1 tsp oregano"],
    ["chix", "White Chicken Chili", ["broth", 1], ["chick", 0.25], ["onion", 0.25], ["jala", 0.25], "1 tbsp cumin, 1 tsp oregano, a can of diced green chiles"],
    ["bbean", "Three-Bean Vegan Chili", ["ctoms", 0.75], ["chick", 0.25], ["onion", 0.25], ["pep", 0.5], "2 tbsp chili powder, 1 tbsp cumin"],
    ["lentil", "Lentil & Vegetable Stew", ["vbroth", 1.25], ["carrot", 0.5], ["celery", 0.25], ["ctoms", 0.25], "1 tsp cumin, 1 tsp smoked paprika, bay leaf"],
    ["chix", "Chicken Tortilla-less Soup", ["broth", 1.25], ["salsa", 0.25], ["pep", 0.25], ["corn", 0.25], "1 tbsp cumin, 1 tsp chili powder, lime"],
    ["chix", "Lemon Chicken Orzo-less Soup", ["broth", 1.5], ["carrot", 0.5], ["celery", 0.25], ["spin", 1], "1 tsp thyme, lemon juice, bay leaf"],
    ["gturk", "Turkey Taco Soup", ["broth", 0.75], ["ctoms", 0.5], ["bbean", 0.25], ["corn", 0.25], "2 tbsp taco seasoning"],
    ["gbeef", "Unstuffed Cabbage Roll Soup", ["broth", 1], ["ctoms", 0.5], ["slaw", 1], ["onion", 0.25], "1 tsp paprika, 1 tsp garlic powder"],
    ["chix", "Chicken Coconut Curry Soup", ["broth", 1], ["coco", 0.25], ["curry", 0.5], ["pep", 0.5], "1 tsp curry powder, lime, cilantro"],
    ["pork", "Pork Green Chile Stew", ["broth", 1], ["pot", 0.5], ["onion", 0.25], ["jala", 0.5], "1 tbsp cumin, 1 tsp oregano, a can of diced green chiles"],
    ["steak", "Beef & Vegetable Stew", ["broth", 1.25], ["carrot", 0.5], ["pot", 0.5], ["celery", 0.25], "1 tbsp tomato paste, thyme, rosemary"],
    ["chix", "Chicken & Wild-Style Rice Soup", ["broth", 1.5], ["brice", 0.33], ["carrot", 0.5], ["celery", 0.25], "1 tsp thyme, 1/4 cup milk stirred in at the end"],
    ["lentil", "Curried Red Lentil Soup", ["vbroth", 1.25], ["coco", 0.15], ["carrot", 0.25], ["onion", 0.25], "1 tbsp curry powder, 1 tsp cumin, lemon"],
    ["chick", "Moroccan Chickpea Stew", ["vbroth", 1], ["ctoms", 0.5], ["spud", 0.5], ["spin", 1], "1 tsp cumin, 1 tsp cinnamon, 1 tsp paprika"],
    ["gturk", "Turkey Meatball & Kale Soup", ["broth", 1.5], ["kale", 1], ["carrot", 0.25], ["parm", 1], "1 tsp Italian seasoning"],
    ["chix", "Buffalo Chicken Soup", ["broth", 1], ["celery", 0.5], ["carrot", 0.25], ["cream", 0.5], "3 tbsp Frank's hot sauce, ranch seasoning"],
    ["gbeef", "Cheeseburger Soup (lighter)", ["broth", 1], ["pot", 0.5], ["ched", 0.08], ["carrot", 0.25], "1 tsp mustard powder, pickles to garnish"],
  ];
  const SMETH = ["Slow Cooker", "Instant Pot", "Stovetop"];
  SOUP.forEach(([pk, nm, ...rest], i) => {
    const season = rest.pop();
    const g = PRO[pk] || GROUND[pk];
    const cat = (GROUND[pk] && GROUND[pk].cat) || g.cat;
    const vegan = !!(g.vegan);
    SMETH.forEach((method, j) => {
      if ((i + j) % 3 === 2 && method === "Stovetop") return; // keep a mix
      const ing = [[g.k || pk, g.q], ...rest, ["garlic", 0.5]];
      add({
        name: (method === "Slow Cooker" ? "Slow Cooker " : method === "Instant Pot" ? "Instant Pot " : "") + nm,
        method, meal: ["Lunch", "Dinner"], pro: cat, vegan, veg: vegan, keto: !rest.some(([k]) => ["bbean", "chick", "corn", "pot", "spud", "brice", "lentil", "carrot"].includes(k)), ing, serv: 6,
        time: method === "Slow Cooker" ? "6-8 hr low" : method === "Instant Pot" ? "40 min" : "45 min",
        extra: season,
        steps: method === "Slow Cooker" ? ["If using ground meat, brown it in a skillet first and drain.", "Add everything to the slow cooker with the seasonings (" + season + ").", "Cook on LOW 6-8 hours or HIGH 3-4 hours.", "Shred any whole meat with two forks, stir, taste for salt and serve."]
          : method === "Instant Pot" ? ["Use Sauté to brown any meat and the onion/garlic 5 min.", "Add the remaining ingredients and seasonings (" + season + ").", "Pressure cook on HIGH 15 min (lentils 12 min, whole meat 20 min), natural release 10 min.", "Shred meat if needed, stir and serve."]
          : ["Brown any meat with the onion and garlic in a large pot, 6-8 min.", "Add the remaining ingredients and seasonings (" + season + ").", "Simmer covered 25-30 min, stirring occasionally.", "Taste for salt and serve."],
      });
    });
  });

  // ---------- T8: burgers ----------
  const BURG = [["gbeef", "Classic", "Grill"], ["gbeef", "Smash", "Blackstone"], ["gbeef", "Jalapeño Cheddar", "Grill"], ["gbeef", "Mushroom Swiss", "Blackstone"], ["gturk", "Turkey", "Grill"], ["gturk", "Greek Turkey", "Stovetop"], ["gturk", "Southwest Turkey", "Blackstone"], ["chix", "Buffalo Chicken", "Air Fryer"], ["salmon", "Salmon", "Stovetop"], ["bbean", "Black Bean", "Air Fryer"], ["chick", "Chickpea Falafel", "Air Fryer"], ["gbeef", "Wisconsin Butter", "Stovetop"]];
  BURG.forEach(([pk, nm, method], i) => {
    const g = GROUND[pk] || PRO[pk];
    [0, 1].forEach((bunless) => {
      const ing = [[g.k, pk === "salmon" ? 5 : g.q], bunless ? ["lettuce", 3] : ["bun", 1], ["tom", 0.25], ["onion", 0.1]];
      if (/Cheddar|Wisconsin/.test(nm)) ing.push(["ched", 0.06]);
      if (/Mushroom/.test(nm)) ing.push(["mush", 0.5], ["mozz", 0.06]);
      if (/Wisconsin/.test(nm)) ing.push(["butter", 0.5]);
      if (/Buffalo/.test(nm)) ing.push(["hot", 1]);
      if (pk === "bbean" || pk === "chick") ing.push(["pcrumb", 0.08], ["egg", 0.25]);
      const vegan = false, veg = pk === "bbean" || pk === "chick";
      add({
        name: nm + " Burgers" + (bunless ? " (Lettuce Wrap)" : "") + " — " + method,
        method, meal: ["Lunch", "Dinner"], pro: veg ? "Vegetarian" : g.cat || "Beef", vegan, veg, keto: !!bunless && !veg, ing, serv: 4, time: "25 min",
        steps: [veg ? "Mash the beans/chickpeas, mix with breadcrumbs, egg and spices, and form 4 patties. Chill 10 min." : "Gently form the meat into 4 patties (thumbprint in the center), season with salt and pepper.", method === "Blackstone" ? "Cook on a hot griddle 3-4 min per side" + (/Smash/.test(nm) ? " (smash balls flat with a press)" : "") + "." : method === "Grill" ? "Grill over medium-high 4-5 min per side." : method === "Air Fryer" ? "Air fry at 380°F for 10-12 min, flipping once." : "Cook in a skillet over medium-high 4-5 min per side.", "Cook to " + (pk === "gbeef" ? "160°F" : pk === "salmon" ? "145°F" : veg ? "golden and heated through" : "165°F") + ". Add cheese in the last minute if using.", bunless ? "Serve wrapped in butter lettuce with tomato and onion." : "Serve on toasted buns with tomato and onion."],
      });
    });
  });

  // ---------- T9: pasta / zoodles ----------
  const PASTA = [["chix", "pesto"], ["chix", "garpar"], ["chix", "italian"], ["shrimp", "garpar"], ["shrimp", "lemon"], ["gturk", "italian"], ["gbeef", "italian"], ["salmon", "lemon"], ["chick", "italian"], ["csaus", "italian"], ["tofu", "thai"], ["chix", "cajun"]];
  PASTA.forEach(([pk, fk], i) => {
    const g = PRO[pk] || GROUND[pk] || { n: "Chicken Sausage", k: "csaus", q: 1, cat: "Chicken" };
    const fl = FLAV[fk];
    [0, 1].forEach((z) => {
      const sauce = fk === "italian" ? [["marinara", 0.5]] : [];
      const ing = [[g.k, g.q], ...fl.ing, ...sauce, z ? ["zoodle", 2] : ["pasta", 2], ["spin", 1], ["parm", 1]];
      add({
        name: fl.n + " " + g.n + (z ? " Zucchini Noodles" : " Pasta"),
        method: z ? "Stovetop" : i % 3 === 0 ? "Instant Pot" : "Stovetop", meal: ["Lunch", "Dinner"], pro: g.cat, vegan: false, veg: pk === "chick", keto: !!z && !!fl.keto, ing, serv: 4, time: "30 min",
        steps: z ? ["Spiralize the zucchini (or use store-bought zoodles); pat dry.", "Cook the " + g.n.toLowerCase() + " in a large skillet until done.", "Add the sauce ingredients and spinach; toss 1-2 min.", "Add the zoodles and toss just 1-2 min so they stay firm. Top with Parmesan."]
          : i % 3 === 0 ? ["Use Sauté to brown the " + g.n.toLowerCase() + " 5 min.", "Add the dry pasta, sauce ingredients and 2 1/2 cups water or broth; make sure the pasta is submerged.", "Pressure cook HIGH for half the box time (about 4 min), quick release.", "Stir in the spinach and Parmesan."]
          : ["Boil the pasta in salted water; save 1/2 cup pasta water.", "Meanwhile cook the " + g.n.toLowerCase() + " in a large skillet until done.", "Add the sauce ingredients, spinach and a splash of pasta water.", "Toss with the pasta and top with Parmesan."],
      });
    });
  });

  // ---------- T10: stuffed peppers ----------
  [["gturk", "Taco Turkey"], ["gbeef", "Italian Beef"], ["chix", "Buffalo Chicken"], ["bbean", "Black Bean & Quinoa"], ["gturk", "Greek Turkey"], ["lentil", "Smoky Lentil"]].forEach(([pk, nm], i) => {
    const g = GROUND[pk];
    ["Oven", "Air Fryer", "Grill"].forEach((method, j) => {
      if (j === 2 && i % 2) return;
      const ing = [[g.k, g.q], ["pep", 1.5], ["ctoms", 0.25], ["onion", 0.1], ["mozz", 0.08], ...(/Quinoa/.test(nm) ? [["quin", 0.33]] : [])];
      add({
        name: nm + " Stuffed Peppers" + (method === "Oven" ? "" : " (" + method + ")"),
        method, meal: ["Lunch", "Dinner"], pro: g.cat, vegan: false, veg: !!g.vegan, keto: !g.vegan && !/Quinoa/.test(nm), ing, serv: 4, time: "40 min",
        steps: ["Halve 4 bell peppers and remove seeds.", "Brown the filling with onion, then stir in crushed tomatoes and seasoning.", "Fill the peppers and top with mozzarella.", method === "Oven" ? "Bake covered at 375°F for 25 min, uncover 5 min." : method === "Air Fryer" ? "Air fry at 360°F for 12-15 min until peppers are tender." : "Grill over indirect medium heat, lid closed, 15-20 min."],
      });
    });
  });

  // ---------- Breakfast ----------
  const BFLAV = [["Denver", [["ham", 1.5], ["pep", 0.25], ["onion", 0.1], ["ched", 0.06]]], ["Spinach Feta", [["spin", 1], ["feta", 0.06], ["ctom", 0.25]]], ["Turkey Sausage & Pepper", [["tsaus", 2], ["pep", 0.25]]], ["Bacon Cheddar", [["bacon", 1.5], ["ched", 0.06]]], ["Southwest", [["bbean", 0.15], ["salsa", 0.08], ["pep", 0.25], ["ched", 0.04]]], ["Mushroom Swiss", [["mush", 0.5], ["mozz", 0.06], ["spin", 0.5]]], ["Greek", [["spin", 0.5], ["feta", 0.05], ["ctom", 0.25]]], ["Italian", [["tsaus", 1.5], ["ctom", 0.25], ["mozz", 0.05]]], ["Veggie Garden", [["zuc", 0.5], ["pep", 0.25], ["mush", 0.25], ["spin", 0.5]]], ["Turkey Bacon & Avocado", [["tbacon", 2], ["avo", 0.15]]]];
  BFLAV.forEach(([nm, adds], i) => {
    const meat = adds.some(([k]) => ["ham", "tsaus", "bacon", "tbacon"].includes(k));
    const pro = meat ? (adds.some(([k]) => k === "ham" || k === "bacon") ? "Pork" : "Turkey") : "Eggs";
    const kfriendly = !adds.some(([k]) => k === "bbean");
    // scramble / skillet
    add({ name: nm + " Egg Scramble" + (i % 2 ? " (Blackstone)" : ""), method: i % 2 ? "Blackstone" : "Stovetop", meal: ["Breakfast"], pro, veg: !meat, vegan: false, keto: kfriendly, serv: 4, time: "15 min",
      ing: [["egg", 2], ["ewhite", 0.25], ...adds, ["oil", 0.25]],
      steps: ["Whisk the eggs and egg whites with salt and pepper.", "Cook any meat and vegetables " + (i % 2 ? "on a medium griddle" : "in a nonstick skillet") + " 4-5 min.", "Pour in the eggs and fold gently over medium-low heat until just set.", "Top with the cheese and serve."] });
    // egg muffin cups
    add({ name: nm + " Egg Muffin Cups" + (i % 2 ? " (Air Fryer)" : ""), method: i % 2 ? "Air Fryer" : "Oven", meal: ["Breakfast", "Snack"], pro, veg: !meat, vegan: false, keto: kfriendly, serv: 6, time: "25 min",
      ing: [["egg", 2], ["milk", 0.04], ...adds],
      steps: ["Whisk eggs with a splash of milk, salt and pepper.", "Divide the fillings among a greased 12-cup muffin tin (or silicone cups).", "Pour the eggs over the fillings, about 3/4 full.", i % 2 ? "Air fry at 300°F for 12-14 min until set." : "Bake at 350°F for 20-22 min until set.", "Cool 5 min. Refrigerate up to 4 days; reheat 30 sec."] });
    // omelet
    if (i < 8) add({ name: nm + " Omelet", method: "Stovetop", meal: ["Breakfast"], pro, veg: !meat, vegan: false, keto: kfriendly, serv: 1, time: "10 min",
      ing: [["egg", 3], ...adds.map(([k, q]) => [k, q * 1.2]), ["butter", 0.25]],
      steps: ["Whisk the eggs with a pinch of salt.", "Cook the fillings first and set aside.", "Melt butter in an 8-inch nonstick pan over medium-low, add eggs and stir gently until mostly set.", "Add fillings to one half, fold, and slide onto a plate."] });
    // breakfast tacos / burritos
    if (i < 8) add({ name: nm + " Breakfast Burritos" + (i % 2 ? " (Blackstone)" : ""), method: i % 2 ? "Blackstone" : "Stovetop", meal: ["Breakfast"], pro, veg: !meat, vegan: false, keto: false, serv: 4, time: "20 min",
      ing: [["egg", 2], ...adds, ["ftort", 1], ["salsa", 0.06]],
      steps: ["Scramble the eggs with the fillings until just set.", "Warm the low-carb tortillas " + (i % 2 ? "on the griddle" : "in a dry skillet") + " 20 sec per side.", "Fill, roll tightly and toast seam-side down 1 min.", "Serve with salsa. They freeze well: wrap in foil, reheat at 375°F 20 min."] });
  });
  // oats, pancakes, smoothies, parfaits, tofu scrambles, shakshuka
  const OATS = [["Peanut Butter Banana", [["pbpow", 2], ["banana", 0.5]]], ["Blueberry Pie", [["berries", 0.5], ["cinn", 0.5]]], ["Apple Cinnamon", [["apple", 0.5], ["cinn", 1]]], ["Chocolate Peanut Butter", [["cocoa", 1], ["pbpow", 2]]], ["Strawberry Cheesecake", [["berries", 0.5], ["cream", 0.5]]], ["Maple Pecan", [["maple", 0.5], ["almond", 0.06]]], ["Tropical Coconut", [["banana", 0.5], ["coco", 0.1]]], ["Carrot Cake", [["carrot", 0.25], ["cinn", 1], ["maple", 0.5]]]];
  OATS.forEach(([nm, adds], i) => {
    const vegan = i % 2 === 1 && !adds.some(([k]) => k === "cream");
    add({ name: nm + (vegan ? " Vegan" : "") + " Protein Overnight Oats", method: "No-cook", meal: ["Breakfast"], pro: vegan ? "Vegan" : "Vegetarian", veg: true, vegan, keto: false, serv: 1, time: "5 min + overnight",
      ing: [["oats", 0.5], vegan ? ["vpow", 1] : ["gyog", 0.5], vegan ? ["amilk", 0.75] : ["milk", 0.5], ["chia", 1], ...adds],
      steps: ["Stir the oats, " + (vegan ? "plant protein, almond milk" : "Greek yogurt, milk") + " and chia together in a jar.", "Mix in the flavorings.", "Cover and refrigerate at least 6 hours or overnight.", "Stir and eat cold, or microwave 1 min."] });
    add({ name: nm + " Protein Pancakes", method: i % 2 ? "Blackstone" : "Stovetop", meal: ["Breakfast"], pro: "Vegetarian", veg: true, vegan: false, keto: false, serv: 2, time: "15 min",
      ing: [["oats", 0.4], ["egg", 1], ["gyog", 0.25], ["ppow", 0.5], ["bpow", 0.5], ...adds],
      steps: ["Blend the oats into flour, then blend in the eggs, yogurt, protein powder and baking powder.", "Fold in the flavorings.", "Cook 1/4-cup scoops " + (i % 2 ? "on a medium-low griddle" : "in a nonstick skillet over medium-low") + ", 2 min per side.", "Top with berries or a drizzle of sugar-free syrup."] });
  });
  const SMOO = [["Berry Blast", [["berries", 1], ["banana", 0.5]]], ["PB Chocolate", [["pbpow", 2], ["cocoa", 1], ["banana", 0.5]]], ["Green Monster", [["spin", 1.5], ["banana", 0.5], ["pb", 0.5]]], ["Strawberry Banana", [["berries", 0.75], ["banana", 0.5]]], ["Mocha", [["cocoa", 1], ["banana", 0.5]]], ["Apple Pie", [["apple", 0.5], ["cinn", 0.5], ["oats", 0.15]]]];
  SMOO.forEach(([nm, adds], i) => {
    [0, 1].forEach((vegan) => add({ name: nm + (vegan ? " Vegan" : "") + " Protein Smoothie", method: "No-cook", meal: ["Breakfast", "Snack"], pro: vegan ? "Vegan" : "Vegetarian", veg: true, vegan: !!vegan, keto: false, serv: 1, time: "5 min",
      ing: [vegan ? ["vpow", 1] : ["ppow", 1], vegan ? ["amilk", 1] : ["milk", 1], ...adds, ["flax", 1]],
      steps: ["Add the milk first, then everything else to a blender.", "Add a handful of ice.", "Blend 45-60 sec until smooth.", "Mocha tip: use 1/2 cup cold brew in place of half the milk."] }));
  });
  [["Berry Almond", [["berries", 0.5], ["almond", 0.05]]], ["Banana Peanut Butter", [["banana", 0.5], ["pb", 1]]], ["Apple Pie", [["apple", 0.5], ["cinn", 0.5], ["oats", 0.1]]], ["Chocolate Cherry", [["cocoa", 1], ["berries", 0.5]]], ["Honey Walnut", [["honey", 0.5], ["almond", 0.05]]]].forEach(([nm, adds]) => {
    add({ name: nm + " Greek Yogurt Parfait", method: "No-cook", meal: ["Breakfast", "Snack"], pro: "Vegetarian", veg: true, vegan: false, keto: false, serv: 1, time: "5 min", ing: [["gyog", 1], ...adds, ["chia", 0.5]], steps: ["Spoon half the yogurt into a glass or bowl.", "Layer half the toppings.", "Repeat the layers.", "Eat now or cover and refrigerate up to 1 day."] });
    add({ name: nm + " Cottage Cheese Bowl", method: "No-cook", meal: ["Breakfast", "Snack"], pro: "Vegetarian", veg: true, vegan: false, keto: false, serv: 1, time: "3 min", ing: [["cott", 0.75], ...adds], steps: ["Scoop the cottage cheese into a bowl.", "Top with the fruit and nuts.", "Add a sprinkle of cinnamon.", "Eat right away."] });
  });
  [["Southwest", [["pep", 0.5], ["bbean", 0.15], ["salsa", 0.08]]], ["Turmeric Veggie", [["spin", 1], ["mush", 0.5], ["onion", 0.1]]], ["Mediterranean", [["ctom", 0.5], ["spin", 1], ["zuc", 0.5]]], ["Breakfast Hash", [["spud", 0.5], ["pep", 0.25], ["onion", 0.1]]]].forEach(([nm, adds], i) => {
    add({ name: nm + " Tofu Scramble" + (i % 2 ? " (Blackstone)" : ""), method: i % 2 ? "Blackstone" : "Stovetop", meal: ["Breakfast"], pro: "Vegan", veg: true, vegan: true, keto: !adds.some(([k]) => ["bbean", "spud"].includes(k)), serv: 2, time: "15 min",
      ing: [["tofu", 5], ...adds, ["oil", 0.5]], extra: "1/2 tsp turmeric, 2 tbsp nutritional yeast, salt and pepper",
      steps: ["Crumble the pressed tofu with your hands.", "Cook the vegetables " + (i % 2 ? "on a medium griddle" : "in a skillet") + " with the oil 4-5 min.", "Add the tofu, turmeric, nutritional yeast, salt and pepper; cook 5 min.", "Serve with salsa or hot sauce."] });
  });
  ["Classic", "Green (Spinach & Feta)", "Spicy Harissa-Style"].forEach((nm, i) => {
    add({ name: nm + " Shakshuka", method: i === 1 ? "Oven" : "Stovetop", meal: ["Breakfast", "Dinner"], pro: "Eggs", veg: true, vegan: false, keto: true, serv: 3, time: "30 min",
      ing: [["egg", 2], i === 1 ? ["spin", 2] : ["ctoms", 0.5], ["pep", 0.33], ["onion", 0.15], ["oil", 0.5], ...(i === 1 ? [["feta", 0.06]] : [])], extra: "1 tsp cumin, 1 tsp paprika" + (i === 2 ? ", 1 tsp crushed red pepper" : ""),
      steps: ["Sauté onion and pepper in the oil 5 min, add garlic and spices 1 min.", i === 1 ? "Add the spinach and wilt, then crumble in feta." : "Add the crushed tomatoes and simmer 10 min until thick.", "Make 6 wells and crack in the eggs.", i === 1 ? "Bake at 375°F for 8-10 min until whites set." : "Cover and simmer 5-7 min until whites set, yolks runny."] });
  });

  // ---------- Snacks ----------
  [["Peanut Butter Chocolate Chip", [["pb", 1], ["choc", 0.5], ["honey", 0.25]]], ["Almond Joy", [["almond", 0.03], ["coco", 0.05], ["choc", 0.5]]], ["Oatmeal Raisin-Style", [["cinn", 0.5], ["maple", 0.25]]], ["Chocolate Protein", [["cocoa", 1], ["pbpow", 1]]], ["Lemon Coconut", [["lemon", 0.1], ["coco", 0.05], ["honey", 0.25]]]].forEach(([nm, adds], i) => {
    const vegan = !adds.some(([k]) => k === "honey");
    add({ name: nm + " Energy Bites", method: "No-cook", meal: ["Snack"], pro: vegan ? "Vegan" : "Vegetarian", veg: true, vegan, keto: false, serv: 12, time: "15 min",
      ing: [["oats", 0.08], vegan ? ["vpow", 0.15] : ["ppow", 0.15], ["flax", 0.5], ...adds], extra: vegan ? "Use maple syrup if a binder is needed" : "",
      steps: ["Stir everything together in a bowl.", "Add a splash of milk if too dry, a few more oats if too wet.", "Roll into 24 balls (2 per serving).", "Chill 30 min. Keeps 1 week refrigerated."] });
  });
  [["Smoky BBQ", "smoky"], ["Ranch", "lemon"], ["Cinnamon Sugar", null], ["Buffalo", "buffalo"], ["Garlic Parmesan", "garpar"], ["Everything Bagel", null]].forEach(([nm, fk], i) => {
    const method = i % 2 ? "Oven" : "Air Fryer";
    add({ name: nm + " Crispy Chickpeas" + (method === "Oven" ? " (Oven)" : ""), method, meal: ["Snack", "Appetizer"], pro: fk === "garpar" || fk === "buffalo" ? "Vegetarian" : "Vegan", veg: true, vegan: !(fk === "garpar" || fk === "buffalo"), keto: false, serv: 4, time: "25 min",
      ing: [["chick", 0.5], ["oil", 0.25], ...(fk ? FLAV[fk].ing.filter(([k]) => !["lemon", "garlic"].includes(k)).map(([k, q]) => [k, q * 0.3]) : []), ...(nm === "Cinnamon Sugar" ? [["cinn", 0.5], ["maple", 0.25]] : [])],
      steps: ["Rinse, drain and dry the chickpeas very well (remove loose skins).", "Toss with the oil and seasoning.", method === "Air Fryer" ? "Air fry at 390°F for 15-18 min, shaking every 5 min." : "Roast at 400°F for 30-35 min, shaking twice.", "Cool 5 min so they crisp up."] });
  });
  [["Classic", [["lmayo", 0.5], ["dijon", 0.15]]], ["Bacon Ranch", [["lmayo", 0.5], ["bacon", 0.25]]], ["Buffalo", [["lmayo", 0.5], ["hot", 0.25]]], ["Greek Yogurt Dill", [["gyog", 0.06], ["dijon", 0.1]]], ["Guacamole", [["avo", 0.1], ["lime", 0.05]]]].forEach(([nm, adds], i) => {
    add({ name: nm + " Deviled Eggs", method: i % 2 ? "Instant Pot" : "Stovetop", meal: ["Snack", "Appetizer"], pro: adds.some(([k]) => k === "bacon") ? "Pork" : "Eggs", veg: !adds.some(([k]) => k === "bacon"), vegan: false, keto: true, serv: 6, time: "25 min",
      ing: [["egg", 1], ...adds],
      steps: [i % 2 ? "Pressure cook eggs on a rack with 1 cup water, HIGH 5 min, natural release 5 min." : "Cover eggs with cold water, bring to a boil, cover off heat 11 min.", "Transfer to ice water, peel and halve.", "Mash yolks with the filling ingredients and salt.", "Pipe or spoon back in; dust with paprika."] });
  });
  [["Turkey Pickle Roll-Ups", [["dturk", 2], ["cream", 0.5], ["pickle", 1]], "Turkey"], ["Turkey Cheddar Roll-Ups", [["dturk", 2], ["ched", 0.06], ["spin", 0.25]], "Turkey"], ["String Cheese & Turkey Wraps", [["dturk", 1.5], ["stick", 1]], "Turkey"], ["Hummus Veggie Snack Box", [["hummus", 0.25], ["carrot", 0.5], ["cuke", 0.5], ["pep", 0.25]], "Vegan"], ["Edamame with Sea Salt", [["edam", 0.5]], "Vegan"], ["Chili-Lime Edamame", [["edam", 0.5], ["lime", 0.1]], "Vegan"], ["Greek Yogurt Ranch Veggie Dip", [["gyog", 0.25], ["carrot", 0.5], ["celery", 0.5]], "Vegetarian"], ["Cottage Cheese Everything Dip", [["cott", 0.5], ["cuke", 0.5], ["pep", 0.25]], "Vegetarian"], ["Tuna Cucumber Bites", [["tuna", 2.5], ["lmayo", 0.5], ["cuke", 0.5]], "Fish & Seafood"], ["Apple & Peanut Butter Stacks", [["apple", 1], ["pb", 1]], "Vegan"], ["Chocolate Protein Mug Cake", [["ppow", 1], ["egg", 1], ["cocoa", 1], ["bpow", 0.5]], "Vegetarian"], ["Peanut Butter Protein Mug Cake", [["ppow", 1], ["egg", 1], ["pbpow", 1], ["bpow", 0.5]], "Vegetarian"], ["Frozen Yogurt Bark", [["gyog", 0.5], ["berries", 0.25], ["choc", 0.25]], "Vegetarian"]].forEach(([nm, ing, cat], i) => {
    const method = /Mug Cake/.test(nm) ? "Microwave" : /Edamame/.test(nm) ? "Microwave" : "No-cook";
    add({ name: nm, method, meal: ["Snack"], pro: cat, veg: ["Vegan", "Vegetarian"].includes(cat), vegan: cat === "Vegan", keto: !/Apple|Mug|Bark|Hummus/.test(nm), serv: 1, time: "5 min", ing,
      steps: method === "Microwave" ? (/Mug/.test(nm) ? ["Whisk everything with 2 tbsp milk in a large mug.", "Microwave 60-75 sec until just set.", "Rest 1 min.", "Top with a spoon of Greek yogurt if you like."] : ["Microwave the edamame covered with a splash of water 3-4 min.", "Drain.", "Toss with sea salt (and lime and chili if using).", "Eat warm or cold."]) : ["Prep and portion the ingredients.", "Assemble as named.", "Keep cold until eating.", "Makes 1 serving; multiply for the week."] });
  });

  // ---------- Appetizers ----------
  const WINGF = ["buffalo", "garpar", "bbq", "lemon", "teri", "cajun", "korean", "jerk", "honeyg", "smoky"];
  WINGF.forEach((fk, i) => {
    ["Air Fryer", "Grill", "Oven", "Smoker"].forEach((method, j) => {
      if ((i + j) % 2) return;
      add({ name: FLAV[fk].n + " Wings" + (method === "Air Fryer" ? " (Air Fryer)" : method === "Grill" ? " (Grilled)" : method === "Smoker" ? " (Smoked)" : " (Oven-Baked)"),
        method, meal: ["Appetizer", "Dinner"], pro: "Chicken", veg: false, vegan: false, keto: !!FLAV[fk].keto, serv: 4, time: method === "Smoker" ? "2 hr" : "45 min",
        ing: [["wings", 6], ...FLAV[fk].ing],
        steps: ["Pat wings very dry; toss with 1 tsp baking powder and salt (crispier skin).", method === "Air Fryer" ? "Air fry at 380°F for 22-25 min, shaking every 8 min." : method === "Grill" ? "Grill over medium indirect heat 25-30 min, turning, then 2-3 min over direct heat." : method === "Smoker" ? "Smoke at 250°F for 1 hr, then crisp at 425°F (grill or oven) 10 min." : "Bake on a rack at 425°F for 40-45 min, flipping once.", "Cook to at least 175°F for tender wings.", "Toss with the sauce/seasoning and serve with celery."] });
    });
  });
  [["Sausage & Cream Cheese", [["tsaus", 1], ["cream", 0.5], ["parm", 0.5]], "Turkey"], ["Spinach Artichoke", [["spin", 0.5], ["cream", 0.5], ["parm", 0.5]], "Vegetarian"], ["Crab-Style Shrimp", [["shrimp", 1], ["cream", 0.4], ["parm", 0.5]], "Fish & Seafood"], ["Italian Turkey", [["gturk", 1], ["mozz", 0.03], ["marinara", 0.03]], "Turkey"]].forEach(([nm, adds, cat], i) => {
    ["Oven", "Air Fryer", "Grill"].forEach((method) => add({ name: nm + " Stuffed Mushrooms" + (method === "Oven" ? "" : " (" + method + ")"), method, meal: ["Appetizer", "Snack"], pro: cat, veg: cat === "Vegetarian", vegan: false, keto: true, serv: 6, time: "30 min",
      ing: [["mush", 0.75], ...adds], steps: ["Remove stems from 24 cremini mushrooms; chop stems.", "Mix the stems with the filling ingredients.", "Fill the caps.", method === "Oven" ? "Bake at 375°F for 18-20 min." : method === "Air Fryer" ? "Air fry at 360°F for 8-10 min." : "Grill on a tray over medium indirect heat 12-15 min."] }));
  });
  ["Air Fryer", "Grill", "Oven", "Smoker"].forEach((method) => {
    add({ name: "Bacon-Wrapped Jalapeño Poppers" + " (" + method + ")", method, meal: ["Appetizer"], pro: "Pork", veg: false, vegan: false, keto: true, serv: 6, time: "35 min", ing: [["jala", 2], ["cream", 1], ["ched", 0.03], ["bacon", 2]], steps: ["Halve 12 jalapeños and scrape out seeds.", "Fill with cream cheese mixed with cheddar.", "Wrap each with a half slice of bacon, secure with a toothpick.", method === "Air Fryer" ? "Air fry at 370°F for 10-12 min." : method === "Grill" ? "Grill over indirect medium heat 20-25 min." : method === "Smoker" ? "Smoke at 275°F for 1 hr until bacon is crisp." : "Bake at 400°F for 20-25 min."] });
    add({ name: "Turkey Jalapeño Poppers (lighter)" + " (" + method + ")", method, meal: ["Appetizer"], pro: "Turkey", veg: false, vegan: false, keto: true, serv: 6, time: "30 min", ing: [["jala", 2], ["cream", 0.5], ["gyog", 0.06], ["tbacon", 2]], steps: ["Halve and seed 12 jalapeños.", "Fill with cream cheese blended with Greek yogurt.", "Wrap with turkey bacon.", method === "Air Fryer" ? "Air fry at 370°F for 10 min." : method === "Grill" ? "Grill indirect 18-20 min." : method === "Smoker" ? "Smoke at 275°F for 50 min." : "Bake at 400°F for 18-20 min."] });
  });
  [["Swedish-Style Turkey", "gturk"], ["BBQ Beef", "gbeef"], ["Teriyaki Chicken", "chix"], ["Buffalo Chicken", "chix"], ["Italian Turkey", "gturk"], ["Greek Lamb-Style Beef", "gbeef"]].forEach(([nm, pk], i) => {
    ["Oven", "Air Fryer", "Slow Cooker"].forEach((method, j) => {
      if (j === 2 && i % 2) return;
      const sauce = /BBQ/.test(nm) ? [["bbq", 1.5]] : /Teriyaki/.test(nm) ? [["teri", 1.5]] : /Buffalo/.test(nm) ? [["hot", 1.5]] : /Italian/.test(nm) ? [["marinara", 0.25]] : /Swedish/.test(nm) ? [["broth", 0.25], ["gyog", 0.06]] : [["tzat", 2]];
      add({ name: nm + " Meatballs" + (method === "Oven" ? "" : " (" + method + ")"), method, meal: ["Appetizer", "Dinner"], pro: GROUND[pk].cat, veg: false, vegan: false, keto: !sauce.some(([k]) => ["bbq", "teri"].includes(k)), serv: 6, time: method === "Slow Cooker" ? "3 hr" : "30 min",
        ing: [[pk, 4], ["egg", 0.17], ["parm", 0.5], ...sauce], extra: "1 tsp garlic powder, 1 tsp onion powder, salt and pepper",
        steps: ["Mix the meat, egg, Parmesan and seasonings; roll 1 1/2-inch balls.", method === "Air Fryer" ? "Air fry at 380°F for 9-11 min." : method === "Slow Cooker" ? "Brown under the broiler 5 min, then slow cook in the sauce on LOW 3 hr." : "Bake on a lined sheet at 400°F for 15-18 min.", "Cook to 165°F.", "Toss with the warm sauce and serve with toothpicks."] });
    });
  });
  [["Caprese Skewers", [["ctom", 0.5], ["mozz", 0.08], ["balsamic", 0.5]], "Vegetarian", "No-cook", true], ["Shrimp Cocktail", [["shrimp", 3], ["salsa", 0.06], ["lemon", 0.1]], "Fish & Seafood", "Stovetop", true], ["Chicken Satay with Peanut Sauce", [["chix", 3], ["pb", 1], ["soy", 0.5], ["lime", 0.1]], "Chicken", "Grill", false], ["Buffalo Cauliflower Bites", [["cauli", 1], ["hot", 1], ["oil", 0.25]], "Vegan", "Air Fryer", true], ["Zucchini Parmesan Chips", [["zuc", 1], ["parm", 1], ["egg", 0.15]], "Vegetarian", "Air Fryer", true], ["Classic Guacamole & Veggies", [["avo", 0.25], ["lime", 0.1], ["onion", 0.05], ["pep", 0.5], ["cuke", 0.5]], "Vegan", "No-cook", true], ["Fresh Pico & Veggie Scoops", [["tom", 0.5], ["onion", 0.05], ["jala", 0.1], ["cuke", 0.5], ["pep", 0.5]], "Vegan", "No-cook", true], ["Greek Turkey Lettuce Cups", [["gturk", 3], ["tzat", 2], ["lettuce", 2], ["cuke", 0.25]], "Turkey", "Stovetop", true], ["Korean Beef Lettuce Cups", [["gbeef", 3], ["gochu", 0.5], ["soy", 0.5], ["lettuce", 2]], "Beef", "Blackstone", false], ["Blackstone Hibachi Shrimp Bites", [["shrimp", 3], ["butter", 0.5], ["soy", 0.5], ["garlic", 0.5]], "Fish & Seafood", "Blackstone", true], ["Pigs in a Blanket (lighter)", [["csaus", 0.5], ["ftort", 0.5], ["dijon", 0.25]], "Chicken", "Air Fryer", false], ["Smoked Salmon Cucumber Bites", [["salmon", 1.5], ["cream", 0.5], ["cuke", 0.5]], "Fish & Seafood", "No-cook", true], ["Spinach Artichoke Dip (Greek yogurt)", [["gyog", 0.25], ["spin", 1], ["parm", 1], ["mozz", 0.04]], "Vegetarian", "Oven", true], ["Buffalo Chicken Dip (lighter)", [["chix", 2], ["gyog", 0.15], ["hot", 1], ["ched", 0.04]], "Chicken", "Slow Cooker", true], ["Black Bean & Corn Salsa", [["bbean", 0.25], ["corn", 0.15], ["tom", 0.25], ["lime", 0.1]], "Vegan", "No-cook", false], ["Bruschetta Halloumi Bites", [["halloumi", 1.5], ["tom", 0.25], ["balsamic", 0.5]], "Vegetarian", "Blackstone", true], ["Grilled Shishito-Style Peppers", [["pep", 1], ["oil", 0.25], ["lime", 0.1]], "Vegan", "Grill", true], ["Air Fryer Pickle Chips", [["pickle", 3], ["pcrumb", 0.06], ["egg", 0.15]], "Vegetarian", "Air Fryer", false], ["Smoked Cheese & Summer Sausage Board (lighter)", [["dturk", 1.5], ["ched", 0.06], ["pickle", 1]], "Turkey", "No-cook", true]].forEach(([nm, ing, cat, method, keto]) => {
    add({ name: nm, method, meal: ["Appetizer", "Snack"], pro: cat, veg: ["Vegan", "Vegetarian"].includes(cat), vegan: cat === "Vegan", keto, serv: 6, time: method === "Slow Cooker" ? "2 hr" : method === "No-cook" ? "10 min" : "25 min", ing,
      steps: method === "No-cook" ? ["Prep and chop the ingredients.", "Combine or assemble on a platter.", "Season with salt, pepper and lime or balsamic as fits.", "Serve chilled."] : method === "Slow Cooker" ? ["Add everything to a small slow cooker.", "Cook on LOW 2 hours, stirring once.", "Shred any chicken and stir smooth.", "Serve warm with celery and carrots."] : ["Prep the ingredients and season.", (method === "Air Fryer" ? "Air fry at 390°F for 8-12 min" : method === "Grill" ? "Grill over medium-high 6-10 min" : method === "Blackstone" ? "Cook on a hot griddle 4-6 min" : method === "Oven" ? "Bake at 375°F for 18-20 min until bubbly" : "Cook over medium-high 3-5 min") + ", turning as needed.", "Cook proteins to a safe temperature.", "Serve warm."] });
  });

  // ---------- finalize ----------
  out.forEach((r) => { r.ing = lines(r); r.cat = r.pro; });
  // tag the hand-written recipes already in RECIPES
  RECIPES.forEach((r) => {
    const t = (r.name + " " + r.ing.join(" ")).toLowerCase();
    r.meal = /breakfast|pancake|oats|hash/.test(t) ? ["Breakfast"] : ["Lunch", "Dinner"];
    r.cat = /shrimp|salmon|cod|fish/.test(t) ? "Fish & Seafood" : /pork/.test(t) ? "Pork" : /turkey/.test(t) && !/chicken/.test(t) ? "Turkey" : /chicken|sausage/.test(t) ? "Chicken" : /steak|sirloin|beef/.test(t) ? "Beef" : /egg/.test(t) ? "Eggs" : "Vegetarian";
    r.veg = r.cat === "Vegetarian" || r.cat === "Eggs"; r.vegan = false; r.keto = false; r.nc = null; r.hand = true;
  });
  const need = 500 - RECIPES.length;
  // balance: keep a spread across meal types by interleaving
  const buckets = {};
  out.forEach((r) => { const k = r.meal[0]; (buckets[k] = buckets[k] || []).push(r); });
  const keys = Object.keys(buckets);
  const picked = [];
  while (picked.length < need && keys.some((k) => buckets[k].length)) keys.forEach((k) => { if (picked.length < need && buckets[k].length) picked.push(buckets[k].shift()); });
  picked.sort((a, b) => a.name.localeCompare(b.name));
  picked.forEach((r) => RECIPES.push(r));
})();

// ---------- dietary tags (scanned from recipe names and ingredients) ----------
(function () {
  const strip = (t) => t.replace(/powdered peanut butter|peanut butter|nut butter|almond butter|butter lettuce|almond milk|coconut milk|plant-based protein powder|almond flour|corn tortillas?|cauliflower rice|zucchini noodles|coconut aminos/g, (m) => (/peanut|almond|nut butter/.test(m) ? " peanut " : " "));
  const RX = {
    gluten: /soy sauce|teriyaki|gochujang|panko|breadcrumb|pasta|\bbuns?\b|naan|pita|\boats\b|overnight oats|bread|wheat|\bbeer\b|lager|biscuit|croissant|couscous|barley|crouton|lasagna|\bflour\b|tortilla|pancake|waffle|orzo(?!-less)|noodle|pigs in a blanket/,
    dairy: /butter|cheese|cheddar|mozzarella|parmesan|feta|provolone|halloumi|swiss|\bmilk\b|yogurt|cottage|tzatziki|ranch|sour cream|\bcream\b|vanilla protein powder|whey|queso|alfredo|caprese|frozen yogurt/,
    egg: /\beggs?\b|egg white|mayo|shakshuka|omelet|frittata|quiche/,
    nut: /peanut|almond|walnut|pecan|cashew|pistachio|pesto|pine nut|hazelnut|satay|nut butter/,
    shellfish: /shrimp|crab|lobster|scallop|clam|mussel|oyster/,
    fish: /salmon|\bcod\b|tilapia|tuna|fish|anchov|halibut|trout|mahi/,
    soy: /\bsoy\b|soy sauce|tofu|tempeh|edamame|teriyaki|gochujang|miso|plant-based protein/,
  };
  RECIPES.forEach((r) => {
    const raw = (r.name + " | " + r.ing.join(" | ")).toLowerCase();
    const t = strip(raw);
    r.free = {};
    Object.keys(RX).forEach((k) => { r.free[k] = !RX[k].test(k === "nut" ? raw.replace(/butter lettuce|nutmeg|coconut/g, " ") : t); });
    r.lowcarb = r.nc != null && r.nc <= 20;
    r.hiPro = r.p >= 30;
  });
})();
