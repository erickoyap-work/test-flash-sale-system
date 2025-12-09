import { flashSaleAPI } from "../http/axios";

export const loadFlashSaleItem = async () => {
    return await flashSaleAPI.get(`/flash-sale-item`);
};
