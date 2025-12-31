import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface NavigationState {
  currentPage: string;
  previousPage: string | null;
}

const initialState: NavigationState = {
  currentPage: "/",
  previousPage: null,
};

const navigationSlice = createSlice({
  name: "navigation",
  initialState,
  reducers: {
    navigateTo: (state, action: PayloadAction<string>) => {
      state.previousPage = state.currentPage;
      state.currentPage = action.payload;
    },
    goBack: (state) => {
      if (state.previousPage) {
        const temp = state.currentPage;
        state.currentPage = state.previousPage;
        state.previousPage = temp;
      }
    },
  },
});

export const { navigateTo, goBack } = navigationSlice.actions;
export default navigationSlice.reducer;

