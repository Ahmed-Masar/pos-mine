import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface AppState {
  isTabletOrLarger: boolean;
  sidebarOpen: boolean;
  theme: "light" | "dark" | "system";
}

const initialState: AppState = {
  isTabletOrLarger: true,
  sidebarOpen: true,
  theme: "system",
};

const appSlice = createSlice({
  name: "app",
  initialState,
  reducers: {
    setDeviceCheck: (state, action: PayloadAction<boolean>) => {
      state.isTabletOrLarger = action.payload;
    },
    toggleSidebar: (state) => {
      state.sidebarOpen = !state.sidebarOpen;
    },
    setSidebarOpen: (state, action: PayloadAction<boolean>) => {
      state.sidebarOpen = action.payload;
    },
    setTheme: (state, action: PayloadAction<"light" | "dark" | "system">) => {
      state.theme = action.payload;
    },
  },
});

export const { setDeviceCheck, toggleSidebar, setSidebarOpen, setTheme } =
  appSlice.actions;
export default appSlice.reducer;

