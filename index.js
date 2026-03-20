require('dotenv').config();
const express = require('express');
const axios = require('axios');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

// Env variables provided by Render
const SHOPIFY_API_KEY = process.env.SHOPIFY_API_KEY;
const SHOPIFY_API_SECRET = process.env.SHOPIFY_API_SECRET;
// E.g., https://your-app-name.onrender.com
const HOST = process.env.HOST;

// Default scopes for a Vape store (orders, inventory, products)
const SCOPES = 'read_products,write_products,read_orders,write_orders,read_inventory,write_inventory,read_customers';

app.get('/', (req, res) => {
    res.send('Shopify OAuth Server is running on Render! ✨');
});

// Step 1: Initiate OAuth flow
app.get('/auth', (req, res) => {
    const shop = req.query.shop;
    if (!shop) return res.status(400).send('Missing shop parameter (e.g., ?shop=29dc29-b8.myshopify.com)');
    
    const state = crypto.randomBytes(16).toString('hex');
    const redirectUri = `${HOST}/auth/callback`;
    
    // Redirect to Shopify consent screen
    const installUrl = `https://${shop}/admin/oauth/authorize?client_id=${SHOPIFY_API_KEY}&scope=${SCOPES}&state=${state}&redirect_uri=${redirectUri}`;
    
    res.redirect(installUrl);
});

// Step 2: Handle OAuth callback
app.get('/auth/callback', async (req, res) => {
    const { shop, hmac, code, state } = req.query;

    if (!shop || !hmac || !code) {
        return res.status(400).send('Required parameters missing');
    }

    // (In production, you MUST verify the HMAC here using the API Secret to ensure it came from Shopify)
    
    // Exchange the code for a permanent access token
    const tokenUrl = `https://${shop}/admin/oauth/access_token`;
    
    try {
        const response = await axios.post(tokenUrl, {
            client_id: SHOPIFY_API_KEY,
            client_secret: SHOPIFY_API_SECRET,
            code,
        });

        const accessToken = response.data.access_token;
        
        // Log it to Render's console
        console.log(`================================`);
        console.log(`SUCCESS! Access token for ${shop}:`);
        console.log(accessToken);
        console.log(`================================`);
        
        res.send(`<h1>OAuth Successful! 🎉</h1>
                  <p>Check your Render console logs for the Access Token!</p>
                  <p>Store: ${shop}</p>`);
    } catch (error) {
        console.error('Error exchanging token:', error.response ? error.response.data : error.message);
        res.status(500).send('Error exchanging token');
    }
});

app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
});
