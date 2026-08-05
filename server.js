const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'database.json');

// Middleware
app.use(cors());
app.use(express.json());
// Serve static frontend files from current directory
app.use(express.static(__dirname));

// Security Middleware for Admin Routes
const ADMIN_PASSWORD = "admin"; // Default simple password

function requireAdmin(req, res, next) {
    const pwd = req.headers['x-admin-password'];
    if (pwd === ADMIN_PASSWORD) {
        next();
    } else {
        res.status(401).json({ error: "Yetkisiz erişim. Şifre yanlış veya eksik." });
    }
}

// Read Database
function readDB() {
    try {
        const data = fs.readFileSync(DB_FILE, 'utf8');
        return JSON.parse(data);
    } catch (err) {
        return { products: [] };
    }
}

// Write Database
function writeDB(data) {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

// --- API ROUTES ---

// GET: Fetch all products (Public)
app.get('/api/products', (req, res) => {
    const db = readDB();
    res.json(db.products);
});

// POST: Add new product (Admin Only)
app.post('/api/products', requireAdmin, (req, res) => {
    const db = readDB();
    const newProduct = req.body;
    
    // Generate an ID (simple logic)
    const maxId = db.products.reduce((max, p) => (p.id > max ? p.id : max), 0);
    newProduct.id = maxId + 1;
    
    db.products.push(newProduct);
    writeDB(db);
    
    res.status(201).json(newProduct);
});

// PUT: Update a product (Admin Only)
app.put('/api/products/:id', requireAdmin, (req, res) => {
    const db = readDB();
    const id = parseInt(req.params.id);
    const index = db.products.findIndex(p => p.id === id);
    
    if (index !== -1) {
        db.products[index] = { ...db.products[index], ...req.body, id };
        writeDB(db);
        res.json(db.products[index]);
    } else {
        res.status(404).json({ error: "Product not found" });
    }
});

// DELETE: Delete a product (Admin Only)
app.delete('/api/products/:id', requireAdmin, (req, res) => {
    const db = readDB();
    const id = parseInt(req.params.id);
    const index = db.products.findIndex(p => p.id === id);
    
    if (index !== -1) {
        const deleted = db.products.splice(index, 1);
        writeDB(db);
        res.json({ success: true, deleted: deleted[0] });
    } else {
        res.status(404).json({ error: "Product not found" });
    }
});

// Start Server
app.listen(PORT, () => {
    console.log(`B2GO Server is running on http://localhost:${PORT}`);
});
