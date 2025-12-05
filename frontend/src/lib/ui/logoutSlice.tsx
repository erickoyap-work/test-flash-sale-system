import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';

interface LogoutState {
    showLogout: boolean;
}

const initialState: LogoutState = {
    showLogout: false,
};

const logoutSlice = createSlice({
    name: 'logout',
    initialState,
    reducers: {
        setShowLogout: (state, action: PayloadAction<boolean>) => {
            state.showLogout = action.payload;
        },
    },
});

export const { setShowLogout } = logoutSlice.actions;
export default logoutSlice.reducer;