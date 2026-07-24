const db = require("./db");

function slugify(str) {
  return str
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const categories = ["Chemises", "T-shirts", "Pantalons", "Vestes", "Accessoires"];

const insertCat = db.prepare("INSERT OR IGNORE INTO categories (name, slug) VALUES (?, ?)");
categories.forEach((c) => insertCat.run(c, slugify(c)));

const catRows = db.prepare("SELECT id, name FROM categories").all();
const catId = (name) => catRows.find((c) => c.name === name).id;

const products = [
  {
    name: "Chemise Oxford Ecru",
    price: 89.9,
    old_price: 109.9,
    category: "Chemises",
    description: "Chemise coupe droite en coton Oxford, idéale bureau ou soirée.",
    image_url: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=600",
    sizes: "S,M,L,XL",
    colors: "Ecru,Bleu ciel",
    stock: 24,
    featured: 1,
  },
  {
    name: "T-shirt Basique Col Rond",
    price: 34.9,
    category: "T-shirts",
    description: "T-shirt en coton peigné, coupe régulière, coloris intemporels.",
    image_url: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600",
    sizes: "S,M,L,XL,XXL",
    colors: "Noir,Blanc,Gris chiné",
    stock: 60,
    featured: 1,
  },
  {
    name: "Pantalon Chino Slim",
    price: 99.9,
    category: "Pantalons",
    description: "Chino slim stretch, confortable toute la journée.",
    image_url: "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=600",
    sizes: "38,40,42,44,46",
    colors: "Beige,Marine,Kaki",
    stock: 30,
    featured: 0,
  },
  {
    name: "Veste Teddy Matelassée",
    price: 189.9,
    old_price: 229.9,
    category: "Vestes",
    description: "Veste teddy à manches matelassées, doublure chaude.",
    image_url: "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600",
    sizes: "S,M,L,XL",
    colors: "Noir,Bordeaux",
    stock: 15,
    featured: 1,
  },
  {
    name: "Ceinture Cuir Réversible",
    price: 49.9,
    category: "Accessoires",
    description: "Ceinture réversible noir/marron, boucle réglable.",
    image_url: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600",
    sizes: "90,95,100,105",
    colors: "Noir/Marron",
    stock: 40,
    featured: 0,
  },
  {
    name: "Chemise Flanelle Carreaux",
    price: 94.9,
    category: "Chemises",
    description: "Chemise flanelle chaude à carreaux, parfaite mi-saison.",
    image_url: "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=600",
    sizes: "S,M,L,XL",
    colors: "Rouge/Noir,Vert/Bleu",
    stock: 20,
    featured: 0,
  },
];

const insertProd = db.prepare(`
  INSERT OR IGNORE INTO products
  (name, slug, description, price, old_price, category_id, image_url, sizes, colors, stock, featured, sort_order)
  VALUES (@name, @slug, @description, @price, @old_price, @category_id, @image_url, @sizes, @colors, @stock, @featured, @sort_order)
`);

products.forEach((p, index) => {
  insertProd.run({
    name: p.name,
    slug: slugify(p.name),
    description: p.description,
    price: p.price,
    old_price: p.old_price || null,
    category_id: catId(p.category),
    image_url: p.image_url,
    sizes: p.sizes,
    colors: p.colors,
    stock: p.stock,
    featured: p.featured,
    sort_order: index + 1,
  });
});

console.log("Seed terminé: catégories + produits d'exemple ajoutés.");
