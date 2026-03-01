// backend/index.js
require('dotenv').config();
const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
app.use(express.json()); // Allows the API to understand JSON data from React
app.use(cors()); // Permits React to connect to this backend

// DATABASE CONNECTION - CHANGE YOUR PASSWORD HERE
const pool = new Pool({
  user: 'postgres', // default user
  host: 'localhost',
  database: 'khatima_veggie', // the DB you made in pgAdmin
  password: '05122004', // Replace with your ACTUAL password
  port: 5432, // default port
});

// ROUTE 1: GET ALL VEGETABLES (for the table)
app.get('/api/vegetables', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM vegetables ORDER BY name');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

// ROUTE 2: ADD OR UPDATE A VEGETABLE (for the form)
// This implements your request: name, image, prices, quantity, warehouse
app.post('/api/vegetables', async (req, res) => {
  const { name, image_url, price, quantity, warehouse_location } = req.body;
  
  try {
    // Basic "upsert" - tries to update, adds if doesn't exist.
    const upsertQuery = `
      INSERT INTO vegetables (name, image_url, price, quantity, warehouse_location, status)
      VALUES ($1, $2, $3, $4, $5, 'In Stock')
      ON CONFLICT (name) DO UPDATE 
      SET image_url = EXCLUDED.image_url, price = EXCLUDED.price, 
          quantity = EXCLUDED.quantity, warehouse_location = EXCLUDED.warehouse_location,
          status = CASE WHEN EXCLUDED.quantity = 0 THEN 'Out of Stock' ELSE 'In Stock' END
      RETURNING *;
    `;
    const result = await pool.query(upsertQuery, [name, image_url, price, quantity, warehouse_location]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update vegetable' });
  }
});

// ROUTE 3: DELETE A VEGETABLE (Remove from stock entirely)
app.delete('/api/vegetables/:id', async (req, res) => {
    try {
      const { id } = req.params;
      await pool.query('DELETE FROM vegetables WHERE id = $1', [id]);
      res.json({ message: "Vegetable removed successfully" });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to delete vegetable' });
    }
  });

// Start the server
app.listen(5000, () => {
  console.log('Backend API running on http://localhost:5000');
});