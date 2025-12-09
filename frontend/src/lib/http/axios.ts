import axios, { type AxiosInstance } from "axios";
import httpConfig from "./httpConfig";

const createAPIInstance = (baseURL: string): AxiosInstance => {
    return axios.create({
        baseURL,
        headers: {
            Accept: "application/json",
            "Content-Type": "application/json"
        }
    });
}

// Flash Sale API
export const flashSaleAPI = createAPIInstance(httpConfig.FLASH_SALE_API_URL);

// Users API
export const usersAPI = createAPIInstance(httpConfig.USERS_API_URL);

// Transactions API
export const transactionsAPI = createAPIInstance(httpConfig.TRANSACTIONS_API_URL);

const appAPIs = [flashSaleAPI, usersAPI, transactionsAPI];

// Add interceptors to all instances
appAPIs.forEach(api => {
    api.interceptors.request.use(
        (config) => {
            const publicEndpoints = ['/login', '/token/refresh'];
            const isPublicEndpoint = publicEndpoints.some(endpoint => 
                config.url?.includes(endpoint)
            );
            
            if (!isPublicEndpoint) {
                const token = localStorage.getItem('accessToken');
                if (token) {
                    config.headers.Authorization = `Bearer ${token}`;
                }
            }
            
            return config;
        },
        (error) => Promise.reject(error)
    );
});

export default {
    flashSaleAPI,
    usersAPI,
    transactionsAPI
};