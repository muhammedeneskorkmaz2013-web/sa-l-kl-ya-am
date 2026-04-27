export interface FoodItem {
  name: string;
  nameTr?: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

export const foodDatabase: FoodItem[] = [
  // Turkish Dishes
  { name: 'Adana Kebab', nameTr: 'Adana Kebap', calories: 350, protein: 25, carbs: 5, fats: 25 },
  { name: 'Iskender Kebab', nameTr: 'İskender Kebap', calories: 800, protein: 45, carbs: 60, fats: 40 },
  { name: 'Lentil Soup', nameTr: 'Mercimek Çorbası', calories: 180, protein: 9, carbs: 25, fats: 5 },
  { name: 'Lahmacun', nameTr: 'Lahmacun', calories: 250, protein: 12, carbs: 32, fats: 8 },
  { name: 'Doner Wrap', nameTr: 'Döner Dürüm', calories: 450, protein: 25, carbs: 40, fats: 20 },
  { name: 'Stuffed Grape Leaves', nameTr: 'Zeytinyağlı Yaprak Sarma', calories: 200, protein: 3, carbs: 28, fats: 10 },
  { name: 'Turkish Meatball', nameTr: 'Kasap Köfte', calories: 300, protein: 20, carbs: 10, fats: 20 },
  { name: 'Simit', nameTr: 'Simit', calories: 275, protein: 7, carbs: 55, fats: 3 },
  { name: 'Manti (Turkish Dumplings)', nameTr: 'Mantı', calories: 350, protein: 15, carbs: 45, fats: 12 },
  { name: 'Baklava (1 slice)', nameTr: 'Baklava (1 dilim)', calories: 330, protein: 4, carbs: 45, fats: 15 },
  { name: 'Kunefe', nameTr: 'Künefe', calories: 450, protein: 12, carbs: 50, fats: 22 },
  { name: 'Pide with Minced Meat', nameTr: 'Kıymalı Pide', calories: 450, protein: 20, carbs: 55, fats: 18 },
  { name: 'Kumpir', nameTr: 'Kumpir', calories: 600, protein: 15, carbs: 80, fats: 25 },
  { name: 'Menemen', nameTr: 'Menemen', calories: 200, protein: 10, carbs: 10, fats: 14 },
  { name: 'Ayran (1 glass)', nameTr: 'Ayran (1 bardak)', calories: 75, protein: 4, carbs: 6, fats: 4 },
  { name: 'Kuru Fasulye (White Bean Stew)', nameTr: 'Kuru Fasulye', calories: 280, protein: 15, carbs: 45, fats: 6 },
  { name: 'Pilav (Rice Pilaf)', nameTr: 'Pirinç Pilavı', calories: 250, protein: 4, carbs: 45, fats: 5 },
  { name: 'Cacik (Tzatziki)', nameTr: 'Cacık', calories: 80, protein: 5, carbs: 6, fats: 4 },
  { name: 'Borek (Cheese)', nameTr: 'Peynirli Börek', calories: 320, protein: 10, carbs: 35, fats: 16 },
  { name: 'Kofte (Meatballs)', nameTr: 'Köfte', calories: 280, protein: 18, carbs: 12, fats: 18 },
  { name: 'Gözleme (Cheese)', nameTr: 'Peynirli Gözleme', calories: 350, protein: 12, carbs: 45, fats: 14 },
  { name: 'Ezogelin Soup', nameTr: 'Ezogelin Çorbası', calories: 150, protein: 7, carbs: 22, fats: 4 },
  { name: 'Icli Kofte', nameTr: 'İçli Köfte', calories: 220, protein: 10, carbs: 25, fats: 10 },
  { name: 'Paca Soup', nameTr: 'Kelle Paça Çorbası', calories: 300, protein: 20, carbs: 10, fats: 20 },
  { name: 'Imam Bayildi', nameTr: 'İmam Bayıldı', calories: 250, protein: 5, carbs: 20, fats: 18 },
  { name: 'Tantuni', nameTr: 'Tantuni', calories: 400, protein: 22, carbs: 35, fats: 18 },
  { name: 'Cig Kofte (Vegetarian)', nameTr: 'Çiğ Köfte (Etsiz)', calories: 200, protein: 6, carbs: 35, fats: 4 },
  { name: 'Kazandibi', nameTr: 'Kazandibi', calories: 280, protein: 8, carbs: 40, fats: 10 },
  { name: 'Sutlac (Rice Pudding)', nameTr: 'Sütlaç', calories: 260, protein: 6, carbs: 40, fats: 8 },

  // International & General Foods
  { name: 'Chicken Breast (Grilled)', nameTr: 'Izgara Tavuk Göğsü', calories: 165, protein: 31, carbs: 0, fats: 3.6 },
  { name: 'Salmon (Baked)', nameTr: 'Fırınlanmış Somon', calories: 206, protein: 22, carbs: 0, fats: 13 },
  { name: 'Steak (Sirloin)', nameTr: 'Biftek (Bonfile)', calories: 250, protein: 26, carbs: 0, fats: 15 },
  { name: 'Boiled Egg', nameTr: 'Haşlanmış Yumurta', calories: 78, protein: 6, carbs: 1, fats: 5 },
  { name: 'Avocado (1 medium)', nameTr: 'Avokado (1 adet)', calories: 234, protein: 3, carbs: 12, fats: 21 },
  { name: 'Banana (1 medium)', nameTr: 'Muz (1 orta boy)', calories: 105, protein: 1, carbs: 27, fats: 0.3 },
  { name: 'Apple (1 medium)', nameTr: 'Elma (1 orta boy)', calories: 95, protein: 0.5, carbs: 25, fats: 0.3 },
  { name: 'Oatmeal (1 bowl)', nameTr: 'Yulaf Ezmesi (1 kase)', calories: 150, protein: 5, carbs: 27, fats: 3 },
  { name: 'Greek Yogurt', nameTr: 'Süzme Yoğurt', calories: 100, protein: 10, carbs: 4, fats: 4 },
  { name: 'Almonds (Handful)', nameTr: 'Badem (Bir avuç)', calories: 164, protein: 6, carbs: 6, fats: 14 },
  { name: 'Brown Rice (1 cup)', nameTr: 'Esmer Pirinç (1 kap)', calories: 216, protein: 5, carbs: 45, fats: 2 },
  { name: 'Quinoa (1 cup)', nameTr: 'Kinoa (1 kap)', calories: 222, protein: 8, carbs: 39, fats: 4 },
  { name: 'Sweet Potato (Baked)', nameTr: 'Tatlı Patates (Fırın)', calories: 114, protein: 2, carbs: 26, fats: 0.1 },
  { name: 'Chicken Salad', nameTr: 'Tavuklu Salata', calories: 350, protein: 25, carbs: 15, fats: 20 },
  { name: 'Whole Wheat Bread (1 slice)', nameTr: 'Tam Buğday Ekmeği (1 dilim)', calories: 70, protein: 3, carbs: 12, fats: 1 },
  { name: 'Tofu (100g)', nameTr: 'Tofu (100g)', calories: 76, protein: 8, carbs: 2, fats: 5 },
  { name: 'Lentils (Cooked, 1 cup)', nameTr: 'Mercimek (Pişmiş, 1 kap)', calories: 230, protein: 18, carbs: 40, fats: 1 },
  { name: 'Broccoli (Cooked, 1 cup)', nameTr: 'Brokoli (Pişmiş, 1 kap)', calories: 55, protein: 4, carbs: 11, fats: 0.6 },
  
  // Fast Food / Restaurant Meals
  { name: 'Cheeseburger (Fast Food)', nameTr: 'Cheeseburger (Fast Food)', calories: 300, protein: 15, carbs: 33, fats: 12 },
  { name: 'French Fries (Medium)', nameTr: 'Patates Kızartması (Orta)', calories: 365, protein: 4, carbs: 48, fats: 17 },
  { name: 'Pizza (Pepperoni, 1 slice)', nameTr: 'Pizza (Sucuklu, 1 dilim)', calories: 298, protein: 12, carbs: 32, fats: 13 },
  { name: 'Caesar Salad (with dressing)', nameTr: 'Sezar Salata (Soslu)', calories: 470, protein: 10, carbs: 23, fats: 40 },
  { name: 'Sushi (California Roll)', nameTr: 'Sushi (California Roll)', calories: 255, protein: 9, carbs: 38, fats: 7 },
  { name: 'Pasta with Tomato Sauce', nameTr: 'Domates Soslu Makarna', calories: 350, protein: 12, carbs: 65, fats: 5 },
  { name: 'Subway Turkey Breast (6 inch)', nameTr: 'Subway Hindi Göğsü (15cm)', calories: 280, protein: 18, carbs: 46, fats: 3 },
  { name: 'McDonalds Big Mac', nameTr: 'McDonalds Big Mac', calories: 550, protein: 25, carbs: 46, fats: 30 },
  { name: 'KFC Original Recipe Chicken (1 piece)', nameTr: 'KFC Orijinal Tavuk (1 parça)', calories: 390, protein: 19, carbs: 11, fats: 21 },
  { name: 'Burger King Whopper', nameTr: 'Burger King Whopper', calories: 650, protein: 28, carbs: 50, fats: 37 },
  { name: 'Starbucks Caramel Frappuccino (Grande)', nameTr: 'Starbucks Karamel Frappuccino (Grande)', calories: 380, protein: 4, carbs: 54, fats: 16 },
  { name: 'Starbucks Latte (Tall, Whole Milk)', nameTr: 'Starbucks Latte (Tall, Tam Yağlı)', calories: 150, protein: 8, carbs: 15, fats: 6 },
  { name: 'Dominos Pizza (Margherita, 1 slice)', nameTr: 'Dominos Pizza (Margarita, 1 dilim)', calories: 200, protein: 9, carbs: 26, fats: 7 },
];
