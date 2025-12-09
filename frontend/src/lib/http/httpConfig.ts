const FLASH_SALE_API_URL = import.meta.env.VITE_FLASH_SALE_API_URL || "http://localhost:3000";
const USERS_API_URL = import.meta.env.VITE_USERS_API_URL || "http://localhost:3001";
const TRANSACTIONS_API_URL = import.meta.env.VITE_TRANSACTIONS_API_URL || "http://localhost:3002";

export default {
    FLASH_SALE_API_URL,
    USERS_API_URL,
    TRANSACTIONS_API_URL
};