// src/store/adminCustomersStore.js
import { create } from "zustand";
import axios from "../lib/axios";
import { toast } from "react-hot-toast";
import { useRateLimitStore } from "./useRateLimitStore";

export const useAdminCustomersStore = create((set, get) => ({
  // STATE
  customers: [],
  total: 0,
  query: { page: 1, limit: 20, search: "" },

  loadingList: false,
  loadingCreate: false,
  error: null,

  // HELPERS
  setQuery: (partial) =>
    set((state) => ({
      query: { ...state.query, ...partial },
    })),

  resetError: () => set({ error: null }),

  // ACTIONS
  fetchCustomers: async (options = {}) => {
    const { setRateLimited } = useRateLimitStore.getState();
    const query = { ...get().query, ...options };

    set({ query, loadingList: true, error: null });

    try {
      const params = new URLSearchParams();
      params.set("page", query.page);
      params.set("limit", query.limit);
      if (query.search) params.set("search", query.search);

      // backend: GET /api/admin/customers?page=&limit=&search=
      const res = await axios.get(`/admin/customers?${params.toString()}`);

      const data = res.data || {};
      const rows = data.data || data.customers || [];
      const total = data.total ?? rows.length;

      set({
        customers: rows,
        total,
        loadingList: false,
      });
    } catch (error) {
      console.error("Admin fetchCustomers error:", error);
      set({ loadingList: false });

      if (error.response?.status === 429) {
        setRateLimited(
          true,
          error.response?.data?.message ||
            "Too many admin requests. Please try again later."
        );
      } else {
        const msg =
          error.response?.data?.message || "Failed to load customers list";
        set({ error: msg });
        toast.error(msg);
      }
    }
  },
  createCustomer: async (payload) => {
    const { setRateLimited } = useRateLimitStore.getState();
    set({ loadingCreate: true, error: null });
  
    try {
      const res = await axios.post("/admin/customers", payload);
      const customer = res.data?.customer;
  
      // refresh list with current query
      const { query } = get();
      await get().fetchCustomers({ page: query.page, search: query.search });
  
      set({ loadingCreate: false });
      toast.success("Customer created successfully");
      return customer || null;
    } catch (error) {
      console.error("admin createCustomer error:", error);
      set({ loadingCreate: false });
  
      if (error.response?.status === 429) {
        setRateLimited(
          true,
          error.response?.data?.message ||
            "Too many admin requests. Please try again later."
        );
      } else {
        const msg =
          error.response?.data?.message || "Failed to register customer";
        set({ error: msg });
        toast.error(msg);
      }
  
      return null;
    }
  },
  

}));
