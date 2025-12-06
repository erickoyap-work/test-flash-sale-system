import axios from "axios";

// TODO: move variables to env file

const axiosInstance = axios.create({
    baseURL: "http://localhost:3000",
    headers: {
        Accept: "application/json"
    }
})

export const loadFlashSaleItem = async (data: any) => {
    return await axiosInstance.post("/flash-sale-item", data);
};

export default axiosInstance;