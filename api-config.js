// Use the local Express server during development and the hosted Render API in production.
const isLocalShopEasy = ["localhost", "127.0.0.1"].includes(window.location.hostname);
window.SHOP_API_BASE_URL = window.SHOP_API_BASE_URL || (
  isLocalShopEasy ? "/api" : "https://shopease-api-reah.onrender.com/api"
);
