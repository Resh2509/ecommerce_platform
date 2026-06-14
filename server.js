const express = require('express');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const path = require('path');
const session = require('express-session');

const app = express();

// ------------------------------
// MIDDLEWARE
// ------------------------------
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.json());

// session (plain-text passwords; session for login)
app.use(session({
  secret: 'replace_with_a_real_secret',
  resave: false,
  saveUninitialized: true,
}));

// expose session user to all views
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  next();
});

// Set EJS as view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Public folder for images, css
app.use(express.static('public'));

// ------------------------------
// MONGODB CONNECTION
// ------------------------------
mongoose.connect('mongodb://127.0.0.1:27017/ecommerceDB')
  .then(() => console.log("✅ MongoDB connected"))
  .catch(err => console.log(err));

// ------------------------------
// MODELS
// ------------------------------
const productSchema = new mongoose.Schema({
  name: String,
  price: Number,
  description: String,
  category: String,
  image: String
});
const Product = mongoose.model('Product', productSchema);

// order model (store items array)
const orderSchema = new mongoose.Schema({
  userId: String, // optional
  items: [
    {
      productId: String,
      name: String,
      price: Number,
      qty: Number
    }
  ],
  total: Number,
  customerName: String,
  address: String,
  phone: String,
  createdAt: { type: Date, default: Date.now }
});
const Order = mongoose.model('Order', orderSchema);

// user model (plain text password as requested)
const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String
});
const User = mongoose.model('User', userSchema);

// cart model (per user)
const cartSchema = new mongoose.Schema({
  userId: String,
  items: [
    {
      productId: String,
      qty: Number
    }
  ]
});
const Cart = mongoose.model('Cart', cartSchema);

// ------------------------------
// ROUTES (PRODUCT + PAGES)
// ------------------------------

// Home page → render index.ejs
app.get('/', async (req, res) => {
  try {
    const products = await Product.find();
    res.render('index', { products });
  } catch (err) {
    res.send("Error loading homepage");
  }
});

// Add Product Form Page
app.get('/add-product', (req, res) => {
  res.render('add');
});

// Add product API
app.post('/api/add-product', async (req, res) => {
  try {
    const newProduct = new Product(req.body);
    await newProduct.save();
    res.json({ message: "Product added successfully" });
  } catch (err) {
    res.status(500).json("Error adding product");
  }
});

// Product detail page
app.get('/product/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    res.render('product', { product });
  } catch (err) {
    res.send("Product not found");
  }
});

// Order page (single product)
app.get('/order/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    res.render('order', { product });
  } catch (err) {
    res.send("Error loading order page");
  }
});

// render cart page
app.get('/cart', (req, res) => {
  // cart page will fetch data via /api/cart
  res.render('cart');
});

// ------------------------------
// AUTH ROUTES (register/login/logout)
// ------------------------------

// show register page
app.get('/register', (req, res) => {
  res.render('register');
});

// register user (plain text password)
app.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const exists = await User.findOne({ email });
    if (exists) return res.send("User already exists. Please login.");

    const user = new User({ name, email, password });
    await user.save();
    // auto-login after register
    req.session.user = { id: user._id, name: user.name, email: user.email };
    res.redirect('/');
  } catch (err) {
    console.log(err);
    res.send("Error registering user");
  }
});

// show login page
app.get('/login', (req, res) => {
  res.render('login');
});

// login user
app.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.send("User not found");

    // plain text comparison
    if (user.password !== password) return res.send("Incorrect password");

    req.session.user = { id: user._id, name: user.name, email: user.email };
    res.redirect('/');
  } catch (err) {
    console.log(err);
    res.send("Error logging in");
  }
});

// logout
app.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/');
});

// ------------------------------
// CART API (server-side cart, per-user)
// ------------------------------

// helper: get or create cart doc for user
async function getCartDoc(userId) {
  let cart = await Cart.findOne({ userId });
  if (!cart) {
    cart = new Cart({ userId, items: [] });
    await cart.save();
  }
  return cart;
}

// add item to cart
app.post('/api/cart/add', async (req, res) => {
  try {
    if (!req.session.user) return res.status(401).json({ message: "Login required" });

    const userId = req.session.user.id;
    const { productId, qty } = req.body;
    const q = Math.max(1, parseInt(qty || 1, 10));

    const cart = await getCartDoc(userId);

    const existing = cart.items.find(i => i.productId === productId);
    if (existing) existing.qty += q;
    else cart.items.push({ productId, qty: q });

    await cart.save();
    res.json({ message: "Added to cart" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error adding to cart" });
  }
});

// update qty
app.post('/api/cart/update', async (req, res) => {
  try {
    if (!req.session.user) return res.status(401).json({ message: "Login required" });
    const userId = req.session.user.id;
    const { productId, qty } = req.body;
    const q = Math.max(1, parseInt(qty || 1, 10));

    const cart = await getCartDoc(userId);
    const item = cart.items.find(i => i.productId === productId);
    if (!item) return res.status(404).json({ message: "Item not found" });

    item.qty = q;
    await cart.save();
    res.json({ message: "Cart updated" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error updating cart" });
  }
});

// remove item
app.post('/api/cart/remove', async (req, res) => {
  try {
    if (!req.session.user) return res.status(401).json({ message: "Login required" });
    const userId = req.session.user.id;
    const { productId } = req.body;

    const cart = await getCartDoc(userId);
    cart.items = cart.items.filter(i => i.productId !== productId);
    await cart.save();
    res.json({ message: "Removed" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error removing item" });
  }
});

// get cart (with product details)
app.get('/api/cart', async (req, res) => {
  try {
    if (!req.session.user) return res.status(401).json({ message: "Login required" });
    const userId = req.session.user.id;
    const cart = await getCartDoc(userId);

    // populate product details
    const detailed = [];
    for (const it of cart.items) {
      const p = await Product.findById(it.productId);
      if (!p) continue;
      detailed.push({
        productId: it.productId,
        name: p.name,
        price: p.price,
        image: p.image,
        qty: it.qty
      });
    }

    res.json(detailed);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error fetching cart" });
  }
});

// ------------------------------
// PLACE ORDER (from cart or single-order form)
// ------------------------------
app.post('/api/place-order', async (req, res) => {
  try {
    // Two supported flows:
    // A) payload contains { cart: [items] } (client-side checkout)
    // B) payload contains single product form fields (productId, customerName, address, phone, quantity)

    let items = [];
    let total = 0;
    let customerName = req.body.customerName || '';
    let address = req.body.address || '';
    let phone = req.body.phone || '';

    if (req.body.cart && Array.isArray(req.body.cart) && req.body.cart.length) {
      // cart checkout sent from client
      for (const it of req.body.cart) {
        const p = await Product.findById(it.productId);
        if (!p) continue;
        const qty = Number(it.qty) || 1;
        items.push({ productId: p._id.toString(), name: p.name, price: p.price, qty });
        total += p.price * qty;
      }
    } else if (req.body.productId) {
      // single product order from order form
      const p = await Product.findById(req.body.productId);
      if (!p) return res.status(400).json({ message: "Product not found" });
      const qty = Number(req.body.quantity) || 1;
      items.push({ productId: p._id.toString(), name: p.name, price: p.price, qty });
      total = p.price * qty;

      // if form didn't submit customer fields, try to use session user name
      if (!customerName && req.session.user) customerName = req.session.user.name;
    } else {
      return res.status(400).json({ message: "No cart or product provided" });
    }

    const order = new Order({
      userId: req.session.user ? req.session.user.id : null,
      items,
      total,
      customerName,
      address,
      phone
    });

    await order.save();

    // if placed from cart, clear user's cart
    if (req.session.user && req.body.cart) {
      const cart = await Cart.findOne({ userId: req.session.user.id });
      if (cart) {
        cart.items = [];
        await cart.save();
      }
    }

    res.render("order-success", { orderId: order._id });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error placing order" });
  }
});

// ------------------------------
// ADMIN-ish: list orders (optional)
// ------------------------------
app.get('/admin/orders', async (req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 }).limit(200);
  res.render('orders', { orders });
});

// ------------------------------
// SERVER
// ------------------------------
app.listen(3000, () => {
  console.log('🚀 Server running at http://localhost:3000');
});
