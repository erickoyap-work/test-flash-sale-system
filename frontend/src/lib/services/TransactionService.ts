import { transactionsAPI } from "../http/axios";

export const purchaseItem = async (itemId: string) => {
    try {
        const response = await transactionsAPI.post('/transaction/create', 
            { itemId, qty: 1 }
        );
        
        return response.data;
    } catch (error) {
        console.error("Purchase item error:", error);
        throw error;
    }
}