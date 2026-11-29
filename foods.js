// Fit Journey food database: [name, serving, calories, protein g]
// Generic values are typical USDA-style estimates. Restaurant values are from
// each chain's published nutrition guide (2025-2026) and vary by location.
const FOODS = [
// ===== Paul's regulars =====
["Coffee + flavored creamer","per 1 tbsp creamer",37,0],
["Banana","1 medium",105,1],
["Yoplait Original yogurt","6 oz cup",150,6],
["Yoplait Light yogurt","6 oz cup",90,5],
["Carrots, raw","1 cup sticks",50,1],
["Ranch, side cup","2 oz cup",260,1],
["Cucumber, sliced","1 cup",16,1],
["Turkey sandwich (white bread, Sargento, 4 turkey)","1 sandwich",290,21],
["Sargento cheese slice","1 slice",80,5],
["Deli turkey","1 slice",15,3],
["White bread","1 slice",75,3],

// ===== Eggs and breakfast =====
["Egg, large","1 egg",72,6],["Egg, fried in butter","1 egg",100,6],["Scrambled eggs with butter","2 eggs",200,13],
["Hard-boiled egg","1 egg",78,6],["Egg whites","1/2 cup",63,13],["Egg Beaters / liquid egg","1/4 cup",30,6],
["Omelet, 3 egg cheese","1 omelet",400,26],["Omelet, 3 egg ham and cheese","1 omelet",450,32],["Omelet, veggie 3 egg","1 omelet",320,21],
["Bacon","1 slice",43,3],["Bacon, thick cut","1 slice",70,5],["Turkey bacon","1 slice",30,2],["Canadian bacon","2 slices",60,10],
["Breakfast sausage link","1 link",85,4],["Sausage patty","1 patty",100,5],["Turkey sausage link","1 link",45,5],["Turkey sausage patty","1 patty",60,6],
["Pancake, 6 inch","1 pancake",175,5],["Pancake, buttermilk 4 inch","1 pancake",90,3],["Waffle, frozen","1 waffle",95,2],["Belgian waffle","1 waffle",310,8],
["French toast","1 slice",150,5],["Pancake syrup","2 tbsp",105,0],["Maple syrup, real","2 tbsp",105,0],["Sugar-free syrup","2 tbsp",15,0],
["Hash browns, griddled","1 cup",330,3],["Hash brown patty, frozen","1 patty",130,1],["Home fries","1 cup",250,4],
["Breakfast burrito, homemade","1 burrito",450,22],["Breakfast sandwich, egg sausage cheese English muffin","1 sandwich",430,20],
["Jimmy Dean Delights croissant / muffin","1 sandwich",240,16],["Biscuits and sausage gravy","1 biscuit + 1/2 cup",500,13],
["Biscuit, buttermilk","1 biscuit",190,4],["Sausage gravy","1/2 cup",190,6],["Quiche","1 slice",400,14],
["Oatmeal, cooked","1 cup",165,6],["Instant oatmeal, flavored","1 packet",160,4],["Overnight oats with milk","1 cup",300,12],["Cream of Wheat","1 cup",130,4],["Grits, cooked","1 cup",150,4],
["Granola","1/2 cup",260,6],["Protein shake, whey with water","1 scoop",120,24],["Protein shake, whey with 2% milk","1 scoop + 1 cup",245,32],
["Premier Protein shake","11 oz",160,30],["Fairlife Core Power","14 oz",230,42],["Muscle Milk","11 oz",160,25],["Protein bar","1 bar",200,20],["Quest bar","1 bar",190,21],
["Pop-Tart","1 pastry",190,2],["Toaster Strudel","1 pastry",180,3],["Nutri-Grain bar","1 bar",120,2],["Belvita breakfast biscuits","1 pack (4)",230,4],

// ===== Cereal =====
["Cheerios","1.5 cups",140,5],["Honey Nut Cheerios","1 cup",140,3],["Frosted Flakes","1 cup",140,1],["Corn Flakes","1 cup",100,2],
["Raisin Bran","1 cup",190,5],["Special K","1 cup",120,6],["Rice Krispies","1.5 cups",150,2],["Frosted Mini-Wheats","25 biscuits",210,6],
["Cinnamon Toast Crunch","1 cup",170,2],["Lucky Charms","1 cup",140,2],["Froot Loops","1.33 cups",150,2],["Life cereal","1 cup",160,4],
["Grape-Nuts","1/2 cup",200,6],["Kashi GO","1.25 cups",180,12],["Honey Bunches of Oats","1 cup",160,3],["Fiber One cereal","2/3 cup",90,2],

// ===== Breads and grains =====
["Toast, white","1 slice",75,3],["Whole wheat bread","1 slice",80,4],["Toast, whole wheat","1 slice",80,4],["Dave's Killer Bread","1 slice",110,5],
["Sourdough bread","1 slice",120,4],["Rye bread","1 slice",85,3],["Marble rye","1 slice",80,3],["Texas toast","1 slice",150,4],["Potato bread","1 slice",110,3],
["Bagel, plain","1 medium",280,11],["Bagel, everything","1 medium",290,11],["Bagel thin","1 thin",110,5],["English muffin","1 muffin",135,5],
["Croissant","1 medium",230,5],["Blueberry muffin","1 large",470,6],["Corn muffin","1 medium",260,5],["Cornbread","1 piece",200,4],
["Dinner roll","1 roll",110,3],["Hawaiian roll","1 roll",90,3],["Garlic bread","1 slice",150,3],["Breadstick, restaurant","1 stick",140,4],
["Hamburger bun","1 bun",140,4],["Brioche bun","1 bun",200,6],["Brat or hot dog bun","1 bun",150,5],["Hoagie / sub roll, 6 inch","1 roll",200,7],["Kaiser roll","1 roll",170,6],
["Pita, white","1 pita",165,5],["Naan","1 piece",260,9],["Flour tortilla, 8 inch","1 tortilla",140,4],["Flour tortilla, 10 inch burrito","1 tortilla",220,6],
["Corn tortilla, 6 inch","1 tortilla",55,1],["Low-carb tortilla","1 tortilla",70,5],["Taco shell, hard","1 shell",60,1],
["White rice, cooked","1 cup",205,4],["Brown rice, cooked","1 cup",215,5],["Jasmine rice, cooked","1 cup",205,4],["Minute rice cup","1 cup",240,5],
["Fried rice, griddle","1 cup",300,8],["Spanish / Mexican rice","1 cup",240,4],["Rice pilaf","1 cup",250,5],["Cauliflower rice","1 cup",25,2],
["Quinoa, cooked","1 cup",222,8],["Couscous, cooked","1 cup",176,6],["Pasta, cooked","1 cup",220,8],["Whole wheat pasta, cooked","1 cup",175,7],
["Egg noodles, cooked","1 cup",220,7],["Ramen noodles, instant","1 package",380,9],["Stuffing","1/2 cup",180,3],["Crackers, saltine","5 crackers",60,1],

// ===== Dairy =====
["Milk, 2%","1 cup",122,8],["Milk, 1%","1 cup",102,8],["Milk, skim","1 cup",83,8],["Milk, whole","1 cup",149,8],["Fairlife 2% milk","1 cup",120,13],
["Chocolate milk","1 cup",190,8],["Almond milk, unsweetened","1 cup",30,1],["Oat milk","1 cup",120,3],["Half and half","1 tbsp",20,0],["Heavy cream","1 tbsp",50,0],
["Coffee creamer, flavored","1 tbsp",35,0],["Coffee creamer, sugar-free","1 tbsp",15,0],["Whipped cream, canned","2 tbsp",15,0],
["Greek yogurt, plain nonfat","3/4 cup",100,17],["Greek yogurt, flavored","5.3 oz cup",130,12],["Chobani Greek yogurt, fruit","5.3 oz",110,11],
["Oikos Triple Zero","5.3 oz",90,15],["Oikos Pro","5.3 oz",140,20],["Light & Fit Greek","5.3 oz",80,12],["Yogurt, regular low fat fruit","6 oz",170,7],
["Cottage cheese, 2%","1/2 cup",90,12],["Cottage cheese, 4%","1/2 cup",110,12],["Sour cream","2 tbsp",60,1],["Light sour cream","2 tbsp",40,2],
["Butter","1 tbsp",102,0],["Margarine / spread","1 tbsp",80,0],["Cream cheese","2 tbsp",100,2],["Cream cheese, light","2 tbsp",60,2],

// ===== Cheese =====
["American cheese","1 slice",60,3],["Cheddar cheese","1 oz",115,7],["Colby Jack","1 oz",110,7],["Pepper Jack","1 oz",110,7],["Swiss cheese","1 slice",80,6],
["Mozzarella","1 oz",85,6],["Provolone","1 slice",80,6],["Muenster","1 slice",80,5],["Parmesan, grated","2 tbsp",40,4],["Feta","1/4 cup",100,5],
["Blue cheese crumbles","1/4 cup",120,7],["Shredded cheese","1/4 cup",110,7],["Cheese curds","1 oz",110,7],["Fried cheese curds","1 basket",650,25],
["String cheese","1 stick",80,7],["Babybel","1 piece",70,5],["Brie","1 oz",95,6],["Velveeta","1 oz",80,4],["Nacho cheese sauce","1/4 cup",120,3],

// ===== Beef and pork =====
["Hamburger patty 80/20","1/4 lb raw",287,19],["Hamburger patty 85/15","1/4 lb raw",243,21],["Smash burger patty 90/10","1/4 lb raw",200,22],
["Ground beef 93/7","4 oz raw",170,23],["Ground beef 80/20, cooked crumbles","1 cup",370,34],["Taco meat, seasoned beef","1/2 cup",220,17],
["Sirloin steak","6 oz cooked",310,50],["Ribeye steak","8 oz cooked",550,50],["New York strip","8 oz cooked",500,52],["Filet mignon","6 oz cooked",340,44],
["Flank steak","6 oz cooked",330,48],["T-bone steak","10 oz cooked",640,54],["Prime rib","10 oz",900,60],["Pot roast","4 oz",250,32],
["Roast beef deli","2 oz",60,10],["Corned beef","3 oz",210,15],["Meatloaf","1 slice",250,17],["Meatballs, beef","3 meatballs",230,14],
["Beef stew","1 cup",250,18],["Beef jerky","1 oz",80,13],["Slim Jim / meat stick","1 stick",100,6],
["Pork chop","6 oz cooked",280,40],["Pork tenderloin","4 oz cooked",160,28],["Pulled pork, plain","4 oz",230,26],["Pulled pork with BBQ sauce","1/2 cup",280,22],
["Pork ribs, BBQ","3 ribs",450,30],["Ham, baked","4 oz",180,22],["Deli ham","2 oz",60,10],["Bratwurst","1 brat",260,12],["Johnsonville cheddar brat","1 brat",290,13],
["Italian sausage","1 link",250,13],["Polish sausage / kielbasa","3 oz",260,10],["Summer sausage","2 oz",180,8],["Hot dog","1 hot dog",150,5],["Hot dog, all beef","1 hot dog",180,6],
["Pepperoni","15 slices",140,6],["Salami / Genoa","1 oz",110,6],["Pastrami","2 oz",90,12],["Chicken sausage","1 link",170,13],

// ===== Poultry =====
["Chicken breast, grilled","4 oz",185,35],["Chicken breast, grilled","6 oz",280,52],["Chicken thigh, boneless","4 oz",230,28],["Chicken thigh, bone-in with skin","1 thigh",230,18],
["Chicken drumstick, with skin","1 drumstick",160,15],["Chicken wing, plain","1 wing",90,7],["Rotisserie chicken, with skin","4 oz",250,30],["Rotisserie chicken, breast no skin","4 oz",180,34],
["Fried chicken breast","1 piece",360,34],["Fried chicken thigh","1 piece",280,18],["Fried chicken drumstick","1 piece",190,14],["Chicken tenders, breaded","3 tenders",350,22],
["Chicken nuggets, frozen","5 nuggets",230,12],["Grilled chicken strips, frozen","3 oz",100,19],["Canned chicken","2.5 oz",70,15],["Shredded BBQ chicken","1/2 cup",200,20],
["Ground turkey 93/7","4 oz raw",170,21],["Turkey breast, roasted","4 oz",160,34],["Turkey burger","1 patty",200,22],["Deli chicken","2 oz",60,11],
["Buffalo chicken dip","1/4 cup",190,9],["Chicken salad","1/2 cup",320,15],["Duck breast","4 oz",230,27],

// ===== Seafood =====
["Salmon","6 oz cooked",350,34],["Salmon, smoked","2 oz",70,10],["Cod or white fish","6 oz cooked",160,35],["Tilapia","6 oz cooked",220,44],["Walleye","6 oz cooked",200,41],
["Perch, pan fried","6 oz",300,32],["Shrimp","4 oz cooked",112,27],["Shrimp, fried","6 pieces",250,12],["Tuna, canned in water","1 can",120,26],["Tuna steak","6 oz",220,50],
["Tuna salad","1/2 cup",190,16],["Crab legs","1 lb in shell",200,40],["Lobster tail","1 tail",150,30],["Scallops","4 oz",125,23],["Fish sticks","6 sticks",280,12],
["Fried fish fillet","1 fillet",300,18],["Friday fish fry plate","1 plate",1300,45],["Shrimp cocktail","6 large shrimp + sauce",120,18],

// ===== Fruit =====
["Apple","1 medium",95,0],["Orange","1 medium",62,1],["Clementine","1 fruit",35,1],["Pear","1 medium",100,1],["Peach","1 medium",60,1],["Plum","1 fruit",30,0],
["Strawberries","1 cup",50,1],["Blueberries","1 cup",85,1],["Raspberries","1 cup",64,1],["Blackberries","1 cup",62,2],["Grapes","1 cup",104,1],
["Watermelon","1 cup",46,1],["Cantaloupe","1 cup",54,1],["Honeydew","1 cup",64,1],["Pineapple","1 cup",82,1],["Mango","1 cup",100,1],
["Cherries","1 cup",90,2],["Kiwi","1 fruit",42,1],["Grapefruit","1/2 fruit",52,1],["Avocado","1/2 avocado",120,2],["Raisins","1 small box",130,1],
["Dried cranberries","1/4 cup",130,0],["Applesauce, unsweetened","1/2 cup",50,0],["Applesauce, sweetened","1/2 cup",90,0],["Fruit cup in juice","1 cup",80,1],["Banana, large","1 large",120,1],

// ===== Vegetables =====
["Baby carrots","10 carrots",35,1],["Celery","2 stalks",13,1],["Broccoli","1 cup",55,4],["Cauliflower","1 cup",27,2],["Green beans","1 cup",35,2],
["Green bean casserole","1/2 cup",160,3],["Asparagus","6 spears",20,2],["Brussels sprouts","1 cup",56,4],["Spinach, raw","2 cups",14,2],["Spinach, cooked","1 cup",41,5],
["Romaine lettuce","2 cups",16,1],["Iceberg lettuce","2 cups",20,1],["Mixed greens","2 cups",18,2],["Kale","2 cups",15,1],["Cabbage, shredded","1 cup",22,1],
["Tomato","1 medium",22,1],["Cherry tomatoes","1 cup",27,1],["Bell pepper","1 medium",30,1],["Onion","1/2 cup chopped",32,1],["Mushrooms","1 cup",15,2],
["Zucchini","1 cup",20,1],["Yellow squash","1 cup",20,1],["Corn on the cob","1 ear",90,3],["Corn, kernels","1/2 cup",70,2],["Peas","1/2 cup",62,4],
["Mixed vegetables, frozen","1 cup",80,4],["Griddled vegetables, light oil","1 cup",90,2],["Stir-fry vegetables","1 cup",60,3],["Sweet potato","1 medium",115,2],
["Baked potato","1 medium",160,4],["Loaded baked potato","1 potato",450,14],["Red potatoes, roasted","1 cup",180,4],["Mashed potatoes","1 cup",240,4],
["Pickles, dill spear","1 spear",5,0],["Sauerkraut","1/2 cup",15,1],["Jalapeño slices","2 tbsp",5,0],["Salsa","2 tbsp",10,0],["Pico de gallo","1/4 cup",10,0],
["Side salad, no dressing","1 bowl",30,2],["Side salad with ranch","1 bowl",200,2],["Caesar salad, side","1 bowl",190,5],["Coleslaw","1/2 cup",150,1],

// ===== Beans and legumes =====
["Black beans","1/2 cup",110,7],["Pinto beans","1/2 cup",120,7],["Refried beans","1/2 cup",120,7],["Baked beans","1/2 cup",160,6],["Kidney beans","1/2 cup",110,7],
["Chickpeas","1/2 cup",135,7],["Lentils, cooked","1/2 cup",115,9],["Edamame","1/2 cup",95,9],["Hummus","2 tbsp",70,2],["Tofu, firm","4 oz",90,10],

// ===== Nuts, seeds, spreads =====
["Almonds","1 oz",165,6],["Peanuts","1 oz",165,7],["Cashews","1 oz",160,5],["Pistachios","1 oz",160,6],["Walnuts","1 oz",185,4],["Pecans","1 oz",195,3],
["Mixed nuts","1 oz",170,5],["Sunflower seeds, shelled","1 oz",165,6],["Pumpkin seeds","1 oz",160,9],["Chia seeds","1 tbsp",60,2],["Flaxseed, ground","1 tbsp",37,1],
["Peanut butter","2 tbsp",190,7],["Peanut butter, powdered (PB2)","2 tbsp",60,6],["Almond butter","2 tbsp",195,7],["Nutella","2 tbsp",200,2],
["Jelly or jam","1 tbsp",50,0],["Honey","1 tbsp",64,0],["Trail mix","1/4 cup",175,5],

// ===== Snacks =====
["Potato chips","1 oz",155,2],["Lay's Classic","1 oz",160,2],["Ruffles","1 oz",160,2],["Doritos","1 oz (12 chips)",150,2],["Cheetos Crunchy","1 oz",160,2],
["Pringles","1 oz",150,1],["Kettle chips","1 oz",150,2],["Baked chips","1 oz",120,2],["Tortilla chips","1 oz",140,2],["Fritos","1 oz",160,2],["SunChips","1 oz",140,2],
["Popcorn, air popped","3 cups",95,3],["Microwave popcorn, butter","1/2 bag",170,3],["Movie theater popcorn, medium","1 medium",720,10],["SkinnyPop","3.75 cups",150,2],
["Pretzels","1 oz",110,3],["Pretzel rod","1 rod",110,3],["Cheez-Its","27 crackers",150,3],["Goldfish crackers","55 pieces",140,3],["Ritz crackers","5 crackers",80,1],
["Triscuits","6 crackers",120,3],["Wheat Thins","16 crackers",140,2],["Graham crackers","2 full sheets",130,2],["Rice cake","1 cake",35,1],["Rice Krispies Treat","1 bar",90,1],
["Granola bar","1 bar",120,2],["Nature Valley Crunchy","2 bars",190,4],["Kind bar","1 bar",200,6],["Clif bar","1 bar",250,10],["RXBAR","1 bar",210,12],
["Fruit snacks","1 pouch",80,1],["Pudding cup","1 cup",100,2],["Jell-O cup","1 cup",70,1],["Sugar-free Jell-O cup","1 cup",10,1],
["Cheese and crackers snack pack","1 pack",190,6],["Lunchables, turkey and cheddar","1 pack",310,13],["Hard pretzels with cheese dip","1 pack",230,6],
["Salsa con queso","1/4 cup",80,2],["Spinach artichoke dip","1/4 cup",170,4],["French onion dip","2 tbsp",60,1],["Pickle, whole dill","1 pickle",15,0],

// ===== Sweets and desserts =====
["Chocolate chip cookie","1 medium",150,2],["Oreo cookies","3 cookies",160,1],["Chips Ahoy","3 cookies",160,2],["Sugar cookie, frosted","1 cookie",200,2],
["Brownie","1 square",230,3],["Cupcake, frosted","1 cupcake",300,3],["Glazed donut","1 donut",250,3],["Cake donut","1 donut",290,3],["Long john / filled donut","1 donut",350,4],
["Kringle (Racine)","1/8 ring",300,4],["Cinnamon roll","1 large",420,6],["Coffee cake","1 slice",260,4],["Banana bread","1 slice",250,4],
["Cheesecake","1 slice",400,7],["Apple pie","1/8 pie",300,3],["Pumpkin pie","1/8 pie",320,6],["Cherry pie","1/8 pie",330,3],["Chocolate cake","1 slice",400,5],
["Ice cream","1/2 cup",140,2],["Premium ice cream","1/2 cup",250,4],["Halo Top","1/2 cup",90,6],["Frozen custard","1/2 cup",200,4],["Ice cream sandwich","1 sandwich",180,3],
["Drumstick cone","1 cone",290,4],["Popsicle","1 bar",45,0],["Fudgsicle","1 bar",90,2],["Candy bar","1 bar",250,4],["Snickers","1 bar",250,4],["Reese's cups","2 cups",210,5],
["M&M's, plain","1 pack",240,2],["Kit Kat","1 bar",210,3],["Twix","2 bars",250,2],["Hershey's milk chocolate","1 bar",210,3],["Dark chocolate","1 oz",170,2],
["Gummy bears","17 pieces",140,3],["Skittles","1 pack",250,0],["Licorice (Twizzlers)","4 pieces",160,1],["Hard candy","3 pieces",60,0],["Jelly beans","35 pieces",140,0],

// ===== Condiments, sauces, dressings, fats =====
["Ketchup","1 tbsp",20,0],["Mustard","1 tbsp",10,0],["Honey mustard","2 tbsp",120,0],["Mayonnaise","1 tbsp",94,0],["Light mayo","1 tbsp",35,0],["Miracle Whip","1 tbsp",40,0],
["BBQ sauce","2 tbsp",70,0],["Buffalo / hot wing sauce","2 tbsp",15,0],["Hot sauce","1 tsp",0,0],["Sriracha","1 tsp",5,0],["Teriyaki sauce","1 tbsp",16,1],
["Soy sauce","1 tbsp",10,1],["Yum yum sauce","2 tbsp",170,0],["Sweet chili sauce","2 tbsp",80,0],["Tartar sauce","2 tbsp",140,0],["Cocktail sauce","1/4 cup",60,1],
["Marinara sauce","1/2 cup",70,2],["Alfredo sauce","1/4 cup",110,2],["Pesto","2 tbsp",150,2],["Gravy, brown","1/4 cup",30,1],["Guacamole","2 tbsp",50,1],
["Ranch dressing","2 tbsp",130,0],["Light ranch","2 tbsp",70,0],["Italian dressing","2 tbsp",80,0],["Caesar dressing","2 tbsp",150,1],["Blue cheese dressing","2 tbsp",140,1],
["Thousand Island","2 tbsp",110,0],["French dressing","2 tbsp",130,0],["Balsamic vinaigrette","2 tbsp",90,0],["Light vinaigrette","2 tbsp",50,0],["Raspberry vinaigrette","2 tbsp",80,0],
["Olive oil","1 tbsp",120,0],["Vegetable / canola oil","1 tbsp",120,0],["Cooking spray","1 second spray",7,0],["Sugar","1 tsp",16,0],["Brown sugar","1 tbsp",52,0],
["Croutons","1/4 cup",50,1],["Bacon bits","1 tbsp",30,3],["Sunflower kernels topping","1 tbsp",50,2],

// ===== Non-alcoholic drinks =====
["Coffee, black","1 cup",2,0],["Coffee with cream and sugar","1 cup",70,0],["Latte, 2% milk","16 oz",190,13],["Cappuccino, 2%","16 oz",130,9],["Mocha, 2% with whip","16 oz",370,13],
["Iced coffee, sweetened with cream","16 oz",180,2],["Cold brew, black","16 oz",5,0],["Hot chocolate","1 cup",190,4],["Tea, unsweetened","1 cup",2,0],
["Orange juice","1 cup",110,2],["Apple juice","1 cup",115,0],["Cranberry juice cocktail","1 cup",140,0],["Lemonade","1 cup",120,0],["Sweet tea","16 oz",160,0],
["Soda, regular","12 oz can",150,0],["Soda, regular","20 oz bottle",250,0],["Soda, diet / zero","12 oz can",0,0],["Mountain Dew","12 oz can",170,0],["Root beer","12 oz can",160,0],
["Gatorade","20 oz",140,0],["Gatorade Zero","20 oz",5,0],["Powerade","20 oz",130,0],["Vitamin Water","20 oz",120,0],["Energy drink (Red Bull)","8.4 oz",110,1],
["Energy drink, sugar-free","12 oz",10,0],["Celsius","12 oz",10,0],["Monster Energy","16 oz",210,0],["Sparkling water","12 oz",0,0],["Water","any",0,0],
["Smoothie, fruit","16 oz",300,4],["Protein smoothie","16 oz",350,25],

// ===== Soups =====
["Chicken noodle soup","1 cup",120,7],["Tomato soup","1 cup",150,4],["Cream of mushroom soup","1 cup",200,4],["Broccoli cheddar soup","1 cup",290,10],
["Clam chowder","1 cup",250,10],["Chili","1 cup",260,20],["Chili with beans and cheese","1 cup",340,22],["Beef vegetable soup","1 cup",150,10],
["Split pea with ham","1 cup",190,12],["Potato soup","1 cup",280,7],["Chicken wild rice soup","1 cup",230,10],["Wisconsin beer cheese soup","1 cup",320,12],
["Booyah","1 cup",180,15],["Ramen, restaurant tonkotsu","1 bowl",800,35],["Pho, beef","1 large bowl",500,30],["Egg drop soup","1 cup",70,3],

// ===== Sandwiches and American meals =====
["Turkey sandwich, homemade","1 sandwich",400,28],["Ham and cheese sandwich","1 sandwich",380,22],["Grilled cheese","1 sandwich",400,14],["PB and J sandwich","1 sandwich",350,12],
["BLT","1 sandwich",450,15],["Tuna melt","1 sandwich",500,25],["Club sandwich","1 sandwich",600,35],["Reuben","1 sandwich",700,35],["Patty melt","1 sandwich",750,38],
["Philly cheesesteak","1 sandwich",650,40],["French dip","1 sandwich",600,40],["Chicken salad sandwich","1 sandwich",550,22],["Sloppy joe","1 sandwich",350,17],
["Cheeseburger, homemade 1/4 lb","1 burger",550,30],["Hamburger, homemade 1/4 lb","1 burger",450,26],["Bacon cheeseburger, restaurant","1 burger",900,45],
["Brat on bun with kraut","1 brat",420,17],["Hot dog on bun","1 hot dog",300,10],["Chili dog","1 hot dog",400,15],["Corn dog","1 corn dog",250,6],
["Chicken wings, buffalo","6 wings",500,38],["Chicken wings, BBQ","6 wings",560,38],["Boneless wings","6 pieces",450,25],["Chicken fingers basket with fries","1 basket",1100,40],
["Chicken pot pie","1 pie",650,20],["Chicken alfredo","1 plate",1100,50],["Chicken parmesan with pasta","1 plate",1000,55],["Mac and cheese","1 cup",380,14],
["Kraft Mac & Cheese, prepared","1 cup",350,10],["Spaghetti with meat sauce","1 plate",550,25],["Spaghetti with meatballs","1 plate",700,30],["Lasagna","1 piece",400,22],
["Tuna casserole","1 cup",350,20],["Tater tot hotdish","1 cup",450,20],["Shepherd's pie","1 cup",400,20],["Pot roast with potatoes and carrots","1 plate",550,40],
["Meatloaf dinner with mashed potatoes","1 plate",700,35],["Fried chicken dinner (2 pc, mashed, biscuit)","1 plate",1100,50],["Pork chop dinner","1 plate",700,45],
["Steak dinner, sirloin with baked potato","1 plate",800,55],["Ribs dinner, half rack","1 plate",1100,60],["Fish tacos","2 tacos",450,22],

// ===== Mexican =====
["Taco, crunchy beef","1 taco",170,8],["Taco, soft chicken","1 taco",200,14],["Taco, street style","1 taco",150,9],["Burrito, chicken, restaurant","1 burrito",1000,55],
["Burrito, bean and cheese","1 burrito",450,18],["Burrito bowl, chicken","1 bowl",700,50],["Quesadilla, chicken","1 quesadilla",500,30],["Quesadilla, cheese","1 quesadilla",450,18],
["Enchiladas, chicken","2 enchiladas",500,28],["Nachos, loaded","1 plate",1200,40],["Fajitas, chicken (no tortillas)","1 serving",350,40],["Chimichanga","1",700,28],
["Tamale","1 tamale",280,9],["Chips and salsa, restaurant basket","1 basket",450,6],["Queso dip, restaurant","1/2 cup",240,8],["Mexican rice and refried beans side","1 plate side",400,12],

// ===== Asian =====
["Orange chicken","1 cup",490,20],["General Tso's chicken","1 cup",500,22],["Sesame chicken","1 cup",450,20],["Kung pao chicken","1 cup",430,25],
["Beef and broccoli","1 cup",300,22],["Sweet and sour chicken","1 cup",450,15],["Chicken lo mein","1 cup",350,15],["Chicken fried rice","1 cup",340,14],
["Egg roll","1 roll",200,6],["Crab rangoon","3 pieces",240,6],["Potstickers","4 pieces",250,10],["Teriyaki chicken bowl","1 bowl",650,40],
["Pad thai, chicken","1 plate",800,35],["Sushi roll, California","8 pieces",260,9],["Sushi roll, spicy tuna","8 pieces",320,14],["Sushi roll, shrimp tempura","8 pieces",450,12],
["Hibachi chicken with fried rice","1 plate",900,50],["Hibachi steak with fried rice","1 plate",1000,55],["Chicken curry with rice","1 plate",700,35],

// ===== Pizza and Italian =====
["Pizza, pepperoni","1 slice (14 in)",310,13],["Pizza, cheese","1 slice (14 in)",285,12],["Pizza, supreme","1 slice (14 in)",330,14],["Pizza, sausage","1 slice (14 in)",320,14],
["Pizza, thin crust pepperoni","1 slice (14 in)",250,11],["Pizza, deep dish","1 slice",450,18],["Frozen pizza, Tombstone pepperoni","1/4 pizza",370,15],
["Frozen pizza, DiGiorno rising crust","1/6 pizza",320,14],["Frozen pizza, Red Baron","1/4 pizza",380,15],["Totino's Party Pizza","1/2 pizza",370,11],["Pizza rolls","6 rolls",220,7],
["Hot Pocket, pepperoni","1 sandwich",350,13],["Lean Cuisine / Healthy Choice meal","1 meal",280,18],["Stouffer's lasagna","1 cup",350,20],
["Breadsticks with cheese","2 sticks",320,14],["Garlic knots","2 knots",200,6],["Fettuccine alfredo","1 plate",1000,25],["Ravioli, cheese with marinara","1 cup",350,15],

// ===== Fast food generic =====
["French fries, fast food","medium",320,4],["French fries, homemade","1 cup",230,3],["Tater tots","9 pieces",160,2],["Onion rings","1 medium order",400,5],
["Curly fries","medium",410,5],["Sweet potato fries","1 cup",260,2],["Mozzarella sticks","4 sticks",400,18],["Chicken sandwich, fast food","1 sandwich",440,28],
["Fish sandwich, fast food","1 sandwich",400,16],["Sub, turkey 6 inch","1 sub",280,18],["Sub, Italian 6 inch","1 sub",450,20],["Sub, meatball 6 inch","1 sub",480,22],
["Wrap, chicken Caesar","1 wrap",600,35],["Milkshake, vanilla","16 oz",530,12],["Milkshake, chocolate","16 oz",580,12],["Soft serve cone","1 cone",230,6],

// ===== McDonald's =====
["McDonald's: Big Mac","1",580,25],["McDonald's: Quarter Pounder with Cheese","1",520,30],["McDonald's: Double Quarter Pounder with Cheese","1",740,48],
["McDonald's: Quarter Pounder Deluxe","1",630,30],["McDonald's: Quarter Pounder Bacon","1",630,36],["McDonald's: McDouble","1",390,22],["McDonald's: Double Cheeseburger","1",440,25],
["McDonald's: Daily Double","1",490,22],["McDonald's: Cheeseburger","1",300,15],["McDonald's: Hamburger","1",250,12],
["McDonald's: McChicken","1",390,14],["McDonald's: McCrispy","1",470,26],["McDonald's: Spicy McCrispy","1",530,27],["McDonald's: Deluxe McCrispy","1",530,27],
["McDonald's: Filet-O-Fish","1",380,16],["McDonald's: McCrispy Strips","3 pc",400,31],["McDonald's: McCrispy Strips","4 pc",530,41],
["McDonald's: Snack Wrap, McCrispy Ranch","1",400,17],["McDonald's: Snack Wrap, McCrispy Spicy","1",390,17],
["McDonald's: Chicken McNuggets","4 pc",170,9],["McDonald's: Chicken McNuggets","6 pc",250,14],["McDonald's: Chicken McNuggets","10 pc",410,23],["McDonald's: Chicken McNuggets","20 pc",830,46],
["McDonald's: Fries","kids",110,2],["McDonald's: Fries","small",230,3],["McDonald's: Fries","medium",320,5],["McDonald's: Fries","large",480,7],["McDonald's: Apple slices","1 bag",15,0],
["McDonald's: Egg McMuffin","1",310,17],["McDonald's: Sausage McMuffin","1",400,14],["McDonald's: Sausage McMuffin with Egg","1",480,20],
["McDonald's: Bacon, Egg & Cheese Biscuit","1",460,17],["McDonald's: Sausage Biscuit","1",460,11],["McDonald's: Sausage Biscuit with Egg","1",530,17],["McDonald's: Egg and Cheese Biscuit","1",390,13],
["McDonald's: Bacon, Egg & Cheese McGriddles","1",430,17],["McDonald's: Sausage, Egg & Cheese McGriddles","1",550,19],["McDonald's: Sausage McGriddles","1",430,11],
["McDonald's: Bacon, Egg & Cheese Bagel","1",590,25],["McDonald's: Steak, Egg & Cheese Bagel","1",680,34],["McDonald's: Sausage Burrito","1",310,13],
["McDonald's: Hash Browns","1",140,2],["McDonald's: Hotcakes","3 cakes w/ syrup, butter",580,9],["McDonald's: Hotcakes and Sausage","1",770,15],
["McDonald's: Big Breakfast","1",1060,26],["McDonald's: Big Breakfast with Hotcakes","1",1340,36],["McDonald's: Fruit & Maple Oatmeal","1",320,6],
["McDonald's: Baked Apple Pie","1",230,2],["McDonald's: Chocolate Chip Cookie","1",170,2],["McDonald's: Vanilla Cone","1",200,5],["McDonald's: Hot Fudge Sundae","1",330,8],
["McDonald's: Hot Caramel Sundae","1",330,7],["McDonald's: McFlurry, OREO","regular",410,10],["McDonald's: McFlurry, M&M'S","regular",570,11],
["McDonald's: Chocolate Shake","small",520,12],["McDonald's: Chocolate Shake","medium",650,15],["McDonald's: Vanilla Shake","small",480,10],["McDonald's: Vanilla Shake","medium",570,12],
["McDonald's: Strawberry Shake","small",470,10],["McDonald's: Strawberry Shake","medium",600,13],
["McDonald's: Premium Roast Coffee, black","medium",10,0],["McDonald's: Iced Coffee (French Vanilla / Caramel)","small",150,1],["McDonald's: Latte","small",140,8],
["McDonald's: Caramel Macchiato","medium",320,10],["McDonald's: Caramel Frappé","small",420,6],["McDonald's: Caramel Frappé","medium",490,7],["McDonald's: Mocha Frappé","medium",490,7],
["McDonald's: Hot Chocolate","small",360,10],["McDonald's: Strawberry Banana Smoothie","medium",240,3],["McDonald's: Coca-Cola","medium",200,0],["McDonald's: Coca-Cola","large",290,0],
["McDonald's: Sweet Tea","medium",160,0],["McDonald's: Orange Juice","medium",190,3],["McDonald's: Diet Coke / unsweet tea","any",0,0],
["McDonald's: Ranch sauce","1 cup",110,0],["McDonald's: BBQ sauce","1 cup",45,0],["McDonald's: Sweet 'N Sour sauce","1 cup",50,0],["McDonald's: Hot Mustard sauce","1 cup",60,1],
["McDonald's: Honey Mustard sauce","1 cup",50,0],["McDonald's: Spicy Buffalo sauce","1 cup",30,0],

// ===== Chipotle (per ingredient serving) =====
["Chipotle: Chicken","1 serving",180,32],["Chipotle: Steak","1 serving",150,21],["Chipotle: Barbacoa","1 serving",170,24],["Chipotle: Carnitas","1 serving",210,23],
["Chipotle: Sofritas","1 serving",150,8],["Chipotle: White rice","1 serving",210,4],["Chipotle: Brown rice","1 serving",210,4],["Chipotle: Black beans","1 serving",130,8],
["Chipotle: Pinto beans","1 serving",130,8],["Chipotle: Fajita veggies","1 serving",20,1],["Chipotle: Fresh tomato salsa","1 serving",25,1],["Chipotle: Roasted chili-corn salsa","1 serving",80,3],
["Chipotle: Tomatillo-green chili salsa","1 serving",15,0],["Chipotle: Tomatillo-red chili salsa","1 serving",30,0],["Chipotle: Cheese","1 serving",110,6],
["Chipotle: Sour cream","1 serving",110,2],["Chipotle: Guacamole","1 serving",230,2],["Chipotle: Queso blanco","1 serving",120,5],["Chipotle: Romaine lettuce","1 serving",5,0],
["Chipotle: Flour tortilla (burrito)","1 tortilla",320,8],["Chipotle: Flour tortilla (taco)","1 tortilla",80,2],["Chipotle: Crispy corn taco shell","1 shell",70,1],
["Chipotle: Chips","regular bag",540,7],["Chipotle: Honey vinaigrette","1 serving",220,1],
["Chipotle: Chicken bowl (white rice, black beans, tomato salsa, cheese)","1 bowl",655,51],["Chipotle: Chicken burrito (white rice, black beans, tomato salsa, cheese)","1 burrito",975,59],
["Chipotle: Steak bowl (white rice, pinto beans, corn salsa, cheese)","1 bowl",680,42],["Chipotle: Double chicken bowl (rice, fajita veggies, tomato salsa)","1 bowl",615,70],

// ===== Popeyes =====
["Popeyes: Chicken breast, classic or spicy","1 piece",380,35],["Popeyes: Chicken thigh, classic or spicy","1 piece",280,17],["Popeyes: Chicken leg, classic or spicy","1 piece",160,14],
["Popeyes: Chicken wing, classic or spicy","1 piece",210,12],["Popeyes: Tenders, classic or spicy","3 pc",390,35],["Popeyes: Tenders, classic or spicy","5 pc",650,58],
["Popeyes: Blackened tenders","3 pc",170,28],["Popeyes: Blackened tenders","5 pc",280,47],["Popeyes: Chicken sandwich, classic or spicy","1",700,28],
["Popeyes: Boneless wings, classic","6 pc",480,27],["Popeyes: Bone-in wings, classic","6 pc",650,38],["Popeyes: Butterfly shrimp","8 pc",360,14],
["Popeyes: Chicken biscuit (breakfast)","1",490,17],["Popeyes: Biscuit","1",230,3],["Popeyes: Cajun fries","regular",270,3],["Popeyes: Cajun fries","large",740,9],
["Popeyes: Red beans and rice","regular",260,7],["Popeyes: Red beans and rice","large",640,18],["Popeyes: Mac and cheese","regular",280,11],["Popeyes: Mac and cheese","large",850,33],
["Popeyes: Mashed potatoes with Cajun gravy","regular",110,3],["Popeyes: Mashed potatoes with Cajun gravy","large",310,7],["Popeyes: Coleslaw","regular",160,1],["Popeyes: Coleslaw","large",480,3],
["Popeyes: Cinnamon apple pie","1",280,3],["Popeyes: Strawberry cream cheese pie","1",300,4],["Popeyes: Buttermilk ranch","1 packet",130,0],["Popeyes: Blackened ranch","1 packet",110,0],
["Popeyes: Mardi Gras mustard","1 packet",90,1],["Popeyes: Sweet heat sauce","1 packet",70,0],["Popeyes: BoldBQ sauce","1 packet",60,0],["Popeyes: Sweet tea","small",180,0],

// ===== Culver's =====
["Culver's: ButterBurger","single",390,20],["Culver's: ButterBurger","double",560,34],["Culver's: ButterBurger","triple",730,48],
["Culver's: ButterBurger Cheese","single",460,24],["Culver's: ButterBurger Cheese","double",700,41],["Culver's: ButterBurger Cheese","triple",940,59],
["Culver's: Deluxe","single",580,24],["Culver's: Deluxe","double",820,41],["Culver's: Bacon Deluxe","single",670,33],["Culver's: Bacon Deluxe","double",910,50],
["Culver's: Mushroom & Swiss ButterBurger","single",530,27],["Culver's: Mushroom & Swiss ButterBurger","double",780,47],["Culver's: Sourdough Melt","single",490,26],["Culver's: Sourdough Melt","double",740,45],
["Culver's: Wisconsin Swiss Melt","single",480,27],["Culver's: Wisconsin Swiss Melt","double",730,47],
["Culver's: Chicken tenders, original","2 pc",260,19],["Culver's: Chicken tenders, original","4 pc",520,39],["Culver's: Chicken tenders, buffalo","4 pc",540,39],
["Culver's: Crispy chicken sandwich","1",690,28],["Culver's: Spicy crispy chicken sandwich","1",680,32],["Culver's: Grilled chicken sandwich","1",480,36],
["Culver's: North Atlantic cod sandwich","1",600,23],["Culver's: Cod dinner","1 piece",350,16],["Culver's: Cod dinner","2 piece",550,29],["Culver's: Cod dinner","3 piece",760,42],
["Culver's: Butterfly jumbo shrimp","6 pc",320,9],["Culver's: Shrimp dinner","6 pc",470,13],["Culver's: Pot roast sandwich","1",410,31],["Culver's: Pot roast dinner","1",500,32],
["Culver's: Pork loin sandwich","1",580,31],["Culver's: Grilled Reuben melt","1",660,37],["Culver's: Grilled cheese","1",360,14],["Culver's: Chopped steak dinner","1",560,33],
["Culver's: Wisconsin cheese curds","medium",490,17],["Culver's: Wisconsin cheese curds","large",980,34],["Culver's: Crinkle cut fries","small",220,3],["Culver's: Crinkle cut fries","medium",350,4],
["Culver's: Crinkle cut fries","large",430,5],["Culver's: Chili cheddar fries","1",610,14],["Culver's: Onion rings","medium",420,5],["Culver's: Coleslaw","medium",200,1],
["Culver's: Mashed potatoes and gravy","medium",130,4],["Culver's: Steamed broccoli","1",40,3],["Culver's: Garden side salad (no dressing)","1",50,3],["Culver's: Pretzel bites with cheese sauce","1",440,15],
["Culver's: Thick cut bacon","2 slices",100,9],["Culver's: Cheddar cheese sauce","1",130,6],
["Culver's: Cranberry Bacon Bleu salad, grilled chicken","1",390,46],["Culver's: Chicken Cashew salad, grilled chicken","1",430,41],["Culver's: Garden Fresco salad, grilled chicken","1",330,39],
["Culver's: Strawberry Fields salad, grilled chicken","1",370,35],["Culver's: George's Chili","medium",310,18],["Culver's: Chicken noodle soup","medium",130,7],["Culver's: Broccoli cheese soup","medium",250,11],
["Culver's: Clam chowder","medium",290,13],["Culver's: Potato with bacon soup","medium",270,10],["Culver's: Wild and brown rice with chicken soup","medium",300,11],
["Culver's: Vanilla custard dish","1 scoop",310,6],["Culver's: Vanilla custard dish","2 scoop",600,11],["Culver's: Chocolate custard dish","1 scoop",290,6],["Culver's: Chocolate custard dish","2 scoop",550,11],
["Culver's: Vanilla cake cone","1 scoop",330,6],["Culver's: Vanilla waffle cone","1 scoop",420,8],["Culver's: Concrete Mixer, vanilla (before mix-ins)","mini",380,7],
["Culver's: Concrete Mixer, vanilla (before mix-ins)","small",630,11],["Culver's: Concrete Mixer, vanilla (before mix-ins)","medium",820,15],["Culver's: Turtle sundae","1 scoop",770,10],
["Culver's: Caramel cashew sundae","1 scoop",730,12],["Culver's: Vanilla shake","small",570,11],["Culver's: Chocolate shake","small",750,12],["Culver's: Chocolate malt","small",780,13],
["Culver's: Root beer float","small",440,6],["Culver's: Root beer","medium",300,0],["Culver's: Sweet tea","medium",180,0],["Culver's: Lemonade","medium",250,0],
];
