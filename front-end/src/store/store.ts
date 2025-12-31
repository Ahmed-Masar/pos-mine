import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import subscribersReducer from './slices/subscribersSlice';
import employeesReducer from './slices/employeesSlice';
import financesReducer from './slices/financesSlice';
import inventoryReducer from './slices/inventorySlice';
import branchesReducer from './slices/branchesSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    subscribers: subscribersReducer,
    employees: employeesReducer,
    finances: financesReducer,
    inventory: inventoryReducer,
    branches: branchesReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST'],
      },
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

