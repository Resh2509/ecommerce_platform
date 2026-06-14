const mongoose = require('mongoose');

mongoose.connect('mongodb://127.0.0.1:27017/ecommerceDB')
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.log(err));

const productSchema = new mongoose.Schema({
    name: String,
    price: Number,
    description: String,
    category: String,
    image: String
});

const Product = mongoose.model('Product', productSchema);

const products = [
    // Footwear
    { name: "Red Running Shoes", price: 1999, description: "Lightweight & comfy", category: "Footwear", image: "shoe1.jpg" },
    { name: "Black Sneakers", price: 2499, description: "Casual everyday sneakers", category: "Footwear", image: "shoe2.jpg" },
    { name: "Formal Leather Shoes", price: 3499, description: "Elegant & durable", category: "Footwear", image: "shoe3.jpg" },

    // Clothing
    { name: "Blue Denim Jacket", price: 2499, description: "Stylish casual jacket", category: "Clothing", image: "jacket1.jpg" },
    { name: "White T-Shirt", price: 799, description: "100% cotton basic tee", category: "Clothing", image: "tshirt1.jpg" },
    { name: "Black Hoodie", price: 1799, description: "Warm & comfy", category: "Clothing", image: "hoodie1.jpg" },
    { name: "Summer Dress", price: 2199, description: "Lightweight & colorful", category: "Clothing", image: "dress1.jpg" },

    // Electronics
    { name: "Wireless Headphones", price: 3499, description: "Noise-cancelling", category: "Electronics", image: "headphones1.jpg" },
    { name: "Smart Watch", price: 4999, description: "Fitness & notifications", category: "Electronics", image: "watch1.jpg" },
    { name: "Bluetooth Speaker", price: 1599, description: "Portable & waterproof", category: "Electronics", image: "speaker1.jpg" },
    { name: "Laptop Bag", price: 1999, description: "Sleek & protective", category: "Electronics", image: "bag1.jpg" },

    // Accessories
    { name: "Classic Backpack", price: 1599, description: "Durable & spacious", category: "Accessories", image: "backpack1.jpg" },
    { name: "Sunglasses", price: 999, description: "UV protection & stylish", category: "Accessories", image: "sunglasses1.jpg" },
    { name: "Leather Wallet", price: 899, description: "Compact & durable", category: "Accessories", image: "wallet1.jpg" },
    { name: "Sports Cap", price: 499, description: "Adjustable & breathable", category: "Accessories", image: "cap1.jpg" }
];

async function seedDB() {
    await Product.deleteMany({}); // Remove existing products
    await Product.insertMany(products);
    console.log("Database seeded with products!");
    mongoose.connection.close();
}

seedDB();
