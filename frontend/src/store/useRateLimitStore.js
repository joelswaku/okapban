// src/store/useRateLimitStore.js
import { create } from "zustand";

export const useRateLimitStore = create((set) => ({
  rateLimited: false,
  message: null,

  setRateLimited: (value, message = null) =>
    set({ rateLimited: value, message }),

  reset: () => set({ rateLimited: false, message: null }),
}));
