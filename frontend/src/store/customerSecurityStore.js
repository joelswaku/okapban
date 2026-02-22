
// src/store/customerSecurityStore.js
import { create } from "zustand";
import axios from "../lib/axios";

export const useCustomerSecurityStore = create((set) => ({
  events: [],
  loading: false,
  error: null,

  fetchLoginEvents: async ({ page = 1, limit = 10 } = {}) => {
    set({ loading: true, error: null });
    try {
      // ✅ correct path: /api/customer/security/login-events
      const res = await axios.get("/customer/security/login-events", {
        params: { page, limit },
      });

      const list =
        res.data?.events ||
        res.data?.loginEvents ||
        res.data?.data ||
        res.data ||
        [];

      set({
        events: Array.isArray(list) ? list : [],
        loading: false,
      });
    } catch (err) {
      console.error("fetchLoginEvents error:", err);
      set({
        loading: false,
        error: err.response?.data?.message || "Failed to load login events",
        events: [],
      });
    }
  },
}));


















// import { create } from "zustand";
// import axios from "../lib/axios";
// import { toast } from "react-hot-toast";
// import { useRateLimitStore } from "./useRateLimitStore";

// export const useCustomerSecurityStore = create((set, get) => ({
//   events: [],
//   total: 0,
//   query: {
//     page: 1,
//     limit: 20,
//   },
//   loading: false,
//   error: null,

//   // 🔥 NEW: last successful login
//   lastEvent: null,
//   loadingLast: false,

//   setQuery: (partial) =>
//     set((state) => ({
//       query: { ...state.query, ...partial },
//     })),

//   resetError: () => set({ error: null }),

//   // existing: list of login events
//   fetchLoginEvents: async ({ page, limit } = {}) => {
//     const { setRateLimited } = useRateLimitStore.getState();
//     const state = get();

//     const nextPage = page ?? state.query.page ?? 1;
//     const nextLimit = limit ?? state.query.limit ?? 20;

//     set({
//       loading: true,
//       error: null,
//       query: { page: nextPage, limit: nextLimit },
//     });

//     try {
//       const res = await axios.get("/customer/security/login-events", {
//         params: {
//           page: nextPage,
//           limit: nextLimit,
//         },
//       });

//       const { events = [], total = 0 } = res.data || {};

//       set({
//         events,
//         total,
//         loading: false,
//       });

//       return true;
//     } catch (error) {
//       console.error("Customer fetchLoginEvents error:", error);
//       set({ loading: false });

//       if (error.response?.status === 429) {
//         setRateLimited(
//           true,
//           error.response?.data?.message ||
//             "Too many requests. Please try again later."
//         );
//       } else {
//         const msg =
//           error.response?.data?.message ||
//           "Unable to load your security activity";
//         set({ error: msg });
//         toast.error(msg);
//       }

//       return false;
//     }
//   },

//   // 🔐 NEW: last successful activity for home badge
//   fetchLastActivity: async () => {
//     const { setRateLimited } = useRateLimitStore.getState();
//     set({ loadingLast: true });

//     try {
//       const res = await axios.get("/customer/security/last-activity");
//       const lastEvent = res.data?.lastEvent || null;

//       set({ lastEvent, loadingLast: false });
//       return true;
//     } catch (error) {
//       console.error("fetchLastActivity error:", error);
//       set({ loadingLast: false });

//       if (error.response?.status === 429) {
//         setRateLimited(
//           true,
//           error.response?.data?.message ||
//             "Too many requests. Please try again later."
//         );
//       }
//       // no toast → avoid noise on home auto-load
//       return false;
//     }
//   },
// }));





















// // src/store/customerSecurityStore.js
// import { create } from "zustand";
// import axios from "../lib/axios";
// import { toast } from "react-hot-toast";
// import { useRateLimitStore } from "./useRateLimitStore";

// export const useCustomerSecurityStore = create((set, get) => ({
//   events: [],
//   total: 0,
//   query: {
//     page: 1,
//     limit: 20,
//   },
//   loading: false,
//   error: null,

//   setQuery: (partial) =>
//     set((state) => ({
//       query: { ...state.query, ...partial },
//     })),

//   resetError: () => set({ error: null }),

//   fetchLoginEvents: async ({ page, limit } = {}) => {
//     const { setRateLimited } = useRateLimitStore.getState();
//     const state = get();

//     const nextPage = page ?? state.query.page ?? 1;
//     const nextLimit = limit ?? state.query.limit ?? 20;

//     set({
//       loading: true,
//       error: null,
//       query: { page: nextPage, limit: nextLimit },
//     });

//     try {
//       const res = await axios.get("/customer/security/login-events", {
//         params: {
//           page: nextPage,
//           limit: nextLimit,
//         },
//       });

//       const { events = [], total = 0 } = res.data || {};

//       set({
//         events,
//         total,
//         loading: false,
//       });

//       return true;
//     } catch (error) {
//       console.error("Customer fetchLoginEvents error:", error);
//       set({ loading: false });

//       if (error.response?.status === 429) {
//         setRateLimited(
//           true,
//           error.response?.data?.message ||
//             "Too many requests. Please try again later."
//         );
//       } else {
//         const msg =
//           error.response?.data?.message ||
//           "Unable to load your security activity";
//         set({ error: msg });
//         toast.error(msg);
//       }

//       return false;
//     }
//   },
// }));
