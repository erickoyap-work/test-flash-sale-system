import { usersAPI } from "../http/axios";

export const loginUser = async (email: string) => {
    try {
        const response = await usersAPI.post('/login', { email });
        
        // Return the data containing accessToken
        return response.data;
    } catch (error) {
        console.error("Login error:", error);
        throw error;
    }
};
