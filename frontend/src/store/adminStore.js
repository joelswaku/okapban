


// src/store/adminStore.js
import { create } from "zustand";
import { toast } from "react-hot-toast";
import axios from "../lib/axios";
import { useRateLimitStore } from "./useRateLimitStore";

const defaultUserQuery = {
  page: 1,
  limit: 20,
  search: "",
  role: "all",
};

const defaultEventsQuery = {
  page: 1,
  limit: 50,
  userId: null,
};



export const useAdminStore = create((set, get) => ({
  // ---------- STATE ----------
  users: [],
  usersTotal: 0,
  userQuery: defaultUserQuery,

  loginEvents: [],
  eventsTotal: 0,
  eventsQuery: defaultEventsQuery,

  dashboardStats: null,

  selectedUser: null,
  loadingUsers: false,
  loadingEvents: false,
  loadingStats: false,
  loadingUserDetail: false,

  error: null,

  // KYC center
  // kycCustomers: [],
  // kycDocuments: [],
  // loadingKyc: false,
  // ---------- KYC CENTER ----------
  kycCustomers: [],
  kycDocuments: [],
  loadingKyc: false,
  kycFilters: {
    customerStatus: "pending", // pending | partial_verified | verified | rejected | all
    docStatus: "pending",      // pending | verified | rejected | all
    search: "",
    dateFrom: "",              // "2025-12-01"
    dateTo: "",                // "2025-12-31"
  },

  setKycFilters: (partial) =>
    set((state) => ({
      kycFilters: { ...state.kycFilters, ...partial },
    })),


  // ---------- HELPERS ----------
  setUserQuery: (partial) =>
    set((state) => ({
      userQuery: { ...state.userQuery, ...partial },
    })),

  setEventsQuery: (partial) =>
    set((state) => ({
      eventsQuery: { ...state.eventsQuery, ...partial },
    })),

  resetAdminError: () => set({ error: null }),

  // ---------- STAFF USERS ----------
  fetchUsers: async (options = {}) => {
    const { setRateLimited } = useRateLimitStore.getState();

    const current = get().userQuery || defaultUserQuery;
    const query = { ...current, ...options };

    set({
      userQuery: query,
      loadingUsers: true,
      error: null,
    });

    try {
      const res = await axios.get("/admin/users", {
        params: {
          page: query.page || 1,
          limit: query.limit || 20,
          search: query.search || "",
          role: query.role || "all",
        },
      });

      const payload = res.data || {};

      const users = Array.isArray(payload.data)
        ? payload.data
        : Array.isArray(payload)
        ? payload
        : [];

      const total =
        typeof payload.total === "number" ? payload.total : users.length;

      set({
        users,
        usersTotal: total,
        loadingUsers: false,
      });
    } catch (error) {
      console.error("Admin fetchUsers error:", error);
      set({ loadingUsers: false });

      if (error.response?.status === 429) {
        setRateLimited(
          true,
          error.response?.data?.message ||
            "Too many admin requests. Please try again later."
        );
      } else {
        const msg =
          error.response?.data?.message || "Failed to load users list";
        set({ error: msg });
        toast.error(msg);
      }
    }
  },

  fetchUserDetail: async (userId) => {
    if (!userId) return;
    const { setRateLimited } = useRateLimitStore.getState();

    set({ loadingUserDetail: true, error: null, selectedUser: null });

    try {
      const res = await axios.get(`/admin/users/${userId}`);

      set({
        selectedUser: res.data || null,
        loadingUserDetail: false,
      });
    } catch (error) {
      console.error("Admin fetchUserDetail error:", error);
      set({ loadingUserDetail: false });

      if (error.response?.status === 429) {
        setRateLimited(
          true,
          error.response?.data?.message ||
            "Too many admin requests. Please try again later."
        );
      } else {
        const msg =
          error.response?.data?.message || "Failed to load user details";
        set({ error: msg });
        toast.error(msg);
      }
    }
  },

  toggleUserActive: async (userId, currentActive) => {
    if (!userId) return;
    const { setRateLimited } = useRateLimitStore.getState();

    try {
      const res = await axios.patch(`/admin/users/${userId}/toggle-active`);

      const updatedActive =
        typeof res.data?.isActive !== "undefined"
          ? res.data.isActive
          : !currentActive;

      set((state) => ({
        users: state.users.map((u) =>
          u.id === userId ? { ...u, isActive: updatedActive } : u
        ),
      }));

      toast.success(
        updatedActive ? "User enabled successfully" : "User disabled successfully"
      );
    } catch (error) {
      console.error("Admin toggleUserActive error:", error);

      if (error.response?.status === 429) {
        setRateLimited(
          true,
          error.response?.data?.message ||
            "Too many admin requests. Please try again later."
        );
      } else {
        const msg =
          error.response?.data?.message ||
          "Failed to change user active status";
        set({ error: msg });
        toast.error(msg);
      }
    }
  },

  // ---------- LOGIN EVENTS ----------
  fetchLoginEvents: async (options = {}) => {
    const { setRateLimited } = useRateLimitStore.getState();

    const current = get().eventsQuery || defaultEventsQuery;
    const query = { ...current, ...options };

    set({
      eventsQuery: query,
      loadingEvents: true,
      error: null,
    });

    try {
      const res = await axios.get("/admin/login-events", {
        params: {
          page: query.page ?? 1,
          limit: query.limit ?? 50,
          userId: query.userId || undefined,
        },
      });

      let events = Array.isArray(res.data?.data) ? res.data.data : [];
      let total = Number(res.data?.total ?? events.length ?? 0);

      if (query.limit && events.length > query.limit) {
        events = events.slice(0, query.limit);
      }

      set({
        loginEvents: events,
        eventsTotal: total,
        loadingEvents: false,
      });
    } catch (error) {
      console.error("Admin fetchLoginEvents error:", error);
      set({ loadingEvents: false });

      if (error.response?.status === 429) {
        setRateLimited(
          true,
          error.response?.data?.message ||
            "Too many admin requests. Please try again later."
        );
      } else {
        const msg =
          error.response?.data?.message ||
          "Failed to load login/security events";
        set({ error: msg });
        toast.error(msg);
      }
    }
  },

  // ---------- DASHBOARD STATS ----------
  fetchDashboardStats: async () => {
    const { setRateLimited } = useRateLimitStore.getState();

    set({ loadingStats: true, error: null });

    try {
      const res = await axios.get("/admin/dashboard-stats");

      set({
        dashboardStats: res.data || null,
        loadingStats: false,
      });
    } catch (error) {
      console.error("Admin fetchDashboardStats error:", error);
      set({ loadingStats: false });

      if (error.response?.status === 429) {
        setRateLimited(
          true,
          error.response?.data?.message ||
            "Too many admin requests. Please try again later."
        );
      } else {
        const msg =
          error.response?.data?.message || "Failed to load dashboard stats";
        set({ error: msg });
        toast.error(msg);
      }
    }
  },

  // ---------- KYC CENTER ----------
  // Fetch both pending customers + identity documents with filters
  fetchKycCenter: async (overrideFilters = {}) => {
    const { setRateLimited } = useRateLimitStore.getState();

    const filters = { ...get().kycFilters, ...overrideFilters };

    set({
      loadingKyc: true,
      error: null,
      kycFilters: filters,
    });

    try {
      // build query strings
      const custParams = new URLSearchParams();
      if (filters.customerStatus && filters.customerStatus !== "all") {
        custParams.set("status", filters.customerStatus);
      }
      if (filters.search) custParams.set("search", filters.search);
      if (filters.dateFrom) custParams.set("dateFrom", filters.dateFrom);
      if (filters.dateTo) custParams.set("dateTo", filters.dateTo);

      const docParams = new URLSearchParams();
      if (filters.docStatus && filters.docStatus !== "all") {
        docParams.set("status", filters.docStatus);
      }
      if (filters.search) docParams.set("search", filters.search);
      if (filters.dateFrom) docParams.set("dateFrom", filters.dateFrom);
      if (filters.dateTo) docParams.set("dateTo", filters.dateTo);

      const [customersRes, docsRes] = await Promise.all([
        axios.get(`/admin/kyc/customers?${custParams.toString()}`),
        axios.get(`/admin/kyc/documents/pending?${docParams.toString()}`),
      ]);

      const kycCustomers = customersRes.data?.customers || [];
      const kycDocuments = docsRes.data?.documents || [];

      set({
        kycCustomers,
        kycDocuments,
        loadingKyc: false,
      });
    } catch (error) {
      console.error("Admin fetchKycCenter error:", error);
      set({ loadingKyc: false });

      if (error.response?.status === 429) {
        setRateLimited(
          true,
          error.response?.data?.message ||
            "Too many admin requests. Please try again later."
        );
      } else {
        const msg =
          error.response?.data?.message ||
          "Failed to load KYC center data";
        set({ error: msg });
        toast.error(msg);
      }
    }
  },

  // fetchKycCenter: async () => {
  //   const { setRateLimited } = useRateLimitStore.getState();

  //   set({ loadingKyc: true, error: null });

  //   try {
  //     const [customersRes, docsRes] = await Promise.all([
  //       axios.get("/admin/kyc/customers"),
  //       axios.get("/admin/kyc/documents/pending"),
  //     ]);

  //     const kycCustomers = customersRes.data?.customers || [];
  //     const kycDocuments = docsRes.data?.documents || [];

  //     set({
  //       kycCustomers,
  //       kycDocuments,
  //       loadingKyc: false,
  //     });
  //   } catch (error) {
  //     console.error("Admin fetchKycCenter error:", error);
  //     set({ loadingKyc: false });

  //     if (error.response?.status === 429) {
  //       setRateLimited(
  //         true,
  //         error.response?.data?.message ||
  //           "Too many admin requests. Please try again later."
  //       );
  //     } else {
  //       const msg =
  //         error.response?.data?.message || "Failed to load KYC center data";
  //       set({ error: msg });
  //       toast.error(msg);
  //     }
  //   }
  // },

  updateKycDocumentStatus: async (id, status, rejectionReason = "") => {
    const { setRateLimited } = useRateLimitStore.getState();

    try {
      await axios.patch(`/admin/kyc/documents/${id}/status`, {
        status,
        rejectionReason,
      });

      toast.success(
        status === "verified" ? "Document verified" : "Document rejected"
      );

      await Promise.all([
        get().fetchKycCenter(),
        get().fetchDashboardStats?.(),
      ]);
    } catch (error) {
      console.error("updateKycDocumentStatus error:", error);

      if (error.response?.status === 429) {
        setRateLimited(
          true,
          error.response?.data?.message ||
            "Too many admin requests. Please try again later."
        );
      } else {
        const msg =
          error.response?.data?.message ||
          "Failed to update document status";
        set({ error: msg });
        toast.error(msg);
      }
    }
  },

  updateCustomerKycStatus: async (customerId, kycStatus) => {
    const { setRateLimited } = useRateLimitStore.getState();

    try {
      await axios.patch(`/admin/kyc/customers/${customerId}/status`, {
        kycStatus,
      });

      toast.success("Customer KYC status updated");

      await Promise.all([
        get().fetchKycCenter(),
        get().fetchDashboardStats?.(),
      ]);
    } catch (error) {
      console.error("updateCustomerKycStatus error:", error);

      if (error.response?.status === 429) {
        setRateLimited(
          true,
          error.response?.data?.message ||
            "Too many admin requests. Please try again later."
        );
      } else {
        const msg =
          error.response?.data?.message ||
          "Failed to update customer KYC status";
        set({ error: msg });
        toast.error(msg);
      }
    }
  },
}));






















// // src/store/adminStore.js
// import { create } from "zustand";
// import { toast } from "react-hot-toast";
// import axios from "../lib/axios";
// import { useRateLimitStore } from "./useRateLimitStore";

// const defaultUserQuery = {
//   page: 1,
//   limit: 20,
//   search: "",
//   role: "all", // "all" | "customer" | "admin" | ...
// };

// const defaultEventsQuery = {
//   page: 1,
//   limit: 50,
//   userId: null,
// };

// export const useAdminStore = create((set, get) => ({
//   // ---------- STATE ----------
//   users: [],
//   usersTotal: 0,
//   userQuery: defaultUserQuery,

//   loginEvents: [],
//   eventsTotal: 0,
//   eventsQuery: defaultEventsQuery,

//   dashboardStats: null,

//   selectedUser: null,
//   loadingUsers: false,
//   loadingEvents: false,
//   loadingStats: false,
//   loadingUserDetail: false,

//   error: null,
//   // NEW: KYC docs
//   kycDocuments: [],
//   loadingKyc: false,



//   // ---------- HELPERS ----------
//   setUserQuery: (partial) =>
//     set((state) => ({
//       userQuery: { ...state.userQuery, ...partial },
//     })),

//   setEventsQuery: (partial) =>
//     set((state) => ({
//       eventsQuery: { ...state.eventsQuery, ...partial },
//     })),

//   resetAdminError: () => set({ error: null }),

//   // ---------- ACTIONS ----------
//   // 1) Fetch users (with pagination + filtering)
//   // 3) Fetch staff users (for dashboard + /admin/staff)
//   // 1) Fetch users (with pagination + filtering)
// fetchUsers: async (options = {}) => {
//   const { setRateLimited } = useRateLimitStore.getState();

//   // ✅ use userQuery (same name as in state)
//   const current = get().userQuery || defaultUserQuery;
//   const query = { ...current, ...options };

//   set({
//     userQuery: query,          // ✅ keep same key name
//     loadingUsers: true,
//     error: null,
//   });

//   try {
//     // backend: GET /api/admin/users
//     const res = await axios.get("/admin/users", {
//       params: {
//         page: query.page || 1,
//         limit: query.limit || 20,
//         search: query.search || "",
//         role: query.role || "all",
//       },
//     });

//     const payload = res.data || {};

//     // If backend returns { data: [...], total: n }
//     const users = Array.isArray(payload.data)
//       ? payload.data
//       : Array.isArray(payload)
//       ? payload
//       : [];

//     const total =
//       typeof payload.total === "number" ? payload.total : users.length;

//     set({
//       users,
//       usersTotal: total,
//       loadingUsers: false,
//     });
//   } catch (error) {
//     console.error("Admin fetchUsers error:", error);
//     set({ loadingUsers: false });

//     if (error.response?.status === 429) {
//       setRateLimited(
//         true,
//         error.response?.data?.message ||
//           "Too many admin requests. Please try again later."
//       );
//     } else {
//       const msg =
//         error.response?.data?.message || "Failed to load users list";
//       set({ error: msg });
//       toast.error(msg);
//     }
//   }
// },

// // 2) Fetch a single user detail (optional, for side panel / staff page)
// fetchUserDetail: async (userId) => {
//   if (!userId) return;
//   const { setRateLimited } = useRateLimitStore.getState();

//   set({ loadingUserDetail: true, error: null, selectedUser: null });

//   try {
//     // ✅ match backend route: /api/admin/users/:id
//     const res = await axios.get(`/admin/users/${userId}`);

//     set({
//       selectedUser: res.data || null,
//       loadingUserDetail: false,
//     });
//   } catch (error) {
//     console.error("Admin fetchUserDetail error:", error);
//     set({ loadingUserDetail: false });

//     if (error.response?.status === 429) {
//       setRateLimited(
//         true,
//         error.response?.data?.message ||
//           "Too many admin requests. Please try again later."
//       );
//     } else {
//       const msg =
//         error.response?.data?.message || "Failed to load user details";
//       set({ error: msg });
//       toast.error(msg);
//     }
//   }
// },

// // 3) Toggle user active/disabled
// toggleUserActive: async (userId, currentActive) => {
//   if (!userId) return;
//   const { setRateLimited } = useRateLimitStore.getState();

//   try {
//     // ✅ match backend route: /api/admin/users/:id/toggle-active
//     const res = await axios.patch(`/admin/users/${userId}/toggle-active`);

//     const updatedActive =
//       typeof res.data?.isActive !== "undefined"
//         ? res.data.isActive
//         : !currentActive;

//     set((state) => ({
//       users: state.users.map((u) =>
//         u.id === userId ? { ...u, isActive: updatedActive } : u
//       ),
//     }));

//     toast.success(
//       updatedActive ? "User enabled successfully" : "User disabled successfully"
//     );
//   } catch (error) {
//     console.error("Admin toggleUserActive error:", error);

//     if (error.response?.status === 429) {
//       setRateLimited(
//         true,
//         error.response?.data?.message ||
//           "Too many admin requests. Please try again later."
//       );
//     } else {
//       const msg =
//         error.response?.data?.message ||
//         "Failed to change user active status";
//       set({ error: msg });
//       toast.error(msg);
//     }
//   }
// },


//   // 4) Fetch login events (with optional userId filter)
//   fetchLoginEvents: async (options = {}) => {
//     const { setRateLimited } = useRateLimitStore.getState();
  
//     // merge new options into existing query state
//     const current = get().eventsQuery || {};
//     const query = { ...current, ...options };
  
//     set({
//       eventsQuery: query,
//       loadingEvents: true,
//       error: null,
//     });
  
//     try {
//       // backend: GET /api/admin/login-events
//       const res = await axios.get("/admin/login-events", {
//         params: {
//           page: query.page ?? 1,
//           limit: query.limit ?? 50,
//           userId: query.userId || undefined,
//         },
//       });
  
//       // backend returns { data: [...], total }
//       let events = Array.isArray(res.data?.data) ? res.data.data : [];
//       let total = Number(res.data?.total ?? events.length ?? 0);
  
//       // optional client-side extra cut if you still want it
//       if (query.limit && events.length > query.limit) {
//         events = events.slice(0, query.limit);
//       }
  
//       set({
//         loginEvents: events,
//         eventsTotal: total,
//         loadingEvents: false,
//       });
//     } catch (error) {
//       console.error("Admin fetchLoginEvents error:", error);
//       set({ loadingEvents: false });
  
//       if (error.response?.status === 429) {
//         setRateLimited(
//           true,
//           error.response?.data?.message ||
//             "Too many admin requests. Please try again later."
//         );
//       } else {
//         const msg =
//           error.response?.data?.message ||
//           "Failed to load login/security events";
//         set({ error: msg });
//         toast.error(msg);
//       }
//     }
//   },
//   // 5) KYC documents (admin review)
//   fetchPendingKycDocuments: async () => {
//     const { setRateLimited } = useRateLimitStore.getState();
//     set({ loadingKyc: true, error: null });

//     try {
//       const res = await axios.get("/admin/kyc/documents/pending");
//       const docs = Array.isArray(res.data?.documents)
//         ? res.data.documents
//         : [];

//       set({
//         kycDocuments: docs,
//         loadingKyc: false,
//       });
//     } catch (error) {
//       console.error("Admin fetchPendingKycDocuments error:", error);
//       set({ loadingKyc: false });

//       if (error.response?.status === 429) {
//         setRateLimited(
//           true,
//           error.response?.data?.message ||
//             "Too many admin requests. Please try again later."
//         );
//       } else {
//         const msg =
//           error.response?.data?.message ||
//           "Failed to load pending KYC documents";
//         set({ error: msg });
//         toast.error(msg);
//       }
//     }
//   },

//   // updateKycDocumentStatus: async (id, status, rejectionReason) => {
//   //   if (!id || !["verified", "rejected"].includes(status)) return;

//   //   const { setRateLimited } = useRateLimitStore.getState();

//   //   try {
//   //     await axios.patch(`/admin/kyc/documents/${id}/status`, {
//   //       status,
//   //       rejectionReason: status === "rejected" ? rejectionReason || null : null,
//   //     });

//   //     // remove from list locally
//   //     set((state) => ({
//   //       kycDocuments: state.kycDocuments.filter((d) => d.id !== id),
//   //     }));

//   //     toast.success(
//   //       status === "verified" ? "Document verified" : "Document rejected"
//   //     );

//   //     // optional: refresh dashboard stats KYC counter
//   //     const refreshStats = get().fetchDashboardStats;
//   //     if (refreshStats) {
//   //       refreshStats().catch(() => {});
//   //     }
//   //   } catch (error) {
//   //     console.error("Admin updateKycDocumentStatus error:", error);

//   //     if (error.response?.status === 429) {
//   //       setRateLimited(
//   //         true,
//   //         error.response?.data?.message ||
//   //           "Too many admin requests. Please try again later."
//   //       );
//   //     } else {
//   //       const msg =
//   //         error.response?.data?.message ||
//   //         "Failed to update KYC document status";
//   //       set({ error: msg });
//   //       toast.error(msg);
//   //     }
//   //   }
//   // },


//   // 5) Dashboard stats
//   fetchDashboardStats: async () => {
//     const { setRateLimited } = useRateLimitStore.getState();

//     set({ loadingStats: true, error: null });

//     try {
//       // backend: GET /api/admin/dashboard-stats
//       const res = await axios.get("/admin/dashboard-stats");

//       set({
//         dashboardStats: res.data || null,
//         loadingStats: false,
//       });
//     } catch (error) {
//       console.error("Admin fetchDashboardStats error:", error);
//       set({ loadingStats: false });

//       if (error.response?.status === 429) {
//         setRateLimited(
//           true,
//           error.response?.data?.message ||
//             "Too many admin requests. Please try again later."
//         );
//       } else {
//         const msg =
//           error.response?.data?.message || "Failed to load dashboard stats";
//         set({ error: msg });
//         toast.error(msg);
//       }
//     }
//   },
//   // ---------- KYC CENTER ----------

//   // Fetch both pending customers + pending identity documents
//   fetchKycCenter: async () => {
//     const { setRateLimited } = useRateLimitStore.getState();

//     set({ loadingKyc: true, error: null });

//     try {
//       const [customersRes, docsRes] = await Promise.all([
//         axios.get("/admin/kyc/customers"),
//         axios.get("/admin/kyc/documents/pending"),
//       ]);

//       const kycCustomers = customersRes.data?.customers || [];
//       const kycDocuments = docsRes.data?.documents || [];

//       set({
//         kycCustomers,
//         kycDocuments,
//         loadingKyc: false,
//       });
//     } catch (error) {
//       console.error("Admin fetchKycCenter error:", error);
//       set({ loadingKyc: false });

//       if (error.response?.status === 429) {
//         setRateLimited(
//           true,
//           error.response?.data?.message ||
//             "Too many admin requests. Please try again later."
//         );
//       } else {
//         const msg =
//           error.response?.data?.message ||
//           "Failed to load KYC center data";
//         set({ error: msg });
//         toast.error(msg);
//       }
//     }
//   },

//   // Approve / reject a single identity document
//   updateKycDocumentStatus: async (id, status, rejectionReason = "") => {
//     const { setRateLimited } = useRateLimitStore.getState();

//     try {
//       await axios.patch(`/admin/kyc/documents/${id}/status`, {
//         status,
//         rejectionReason,
//       });

//       toast.success(
//         status === "verified" ? "Document verified" : "Document rejected"
//       );

//       // refresh KYC lists and dashboard stats
//       await Promise.all([
//         get().fetchKycCenter(),
//         get().fetchDashboardStats?.(),
//       ]);
//     } catch (error) {
//       console.error("updateKycDocumentStatus error:", error);

//       if (error.response?.status === 429) {
//         setRateLimited(
//           true,
//           error.response?.data?.message ||
//             "Too many admin requests. Please try again later."
//         );
//       } else {
//         const msg =
//           error.response?.data?.message ||
//           "Failed to update document status";
//         set({ error: msg });
//         toast.error(msg);
//       }
//     }
//   },

//   // Optional: manually override customer-level KYC status
//   updateCustomerKycStatus: async (customerId, kycStatus) => {
//     const { setRateLimited } = useRateLimitStore.getState();

//     try {
//       await axios.patch(`/admin/kyc/customers/${customerId}/status`, {
//         kycStatus,
//       });

//       toast.success("Customer KYC status updated");

//       // refresh
//       await Promise.all([
//         get().fetchKycCenter(),
//         get().fetchDashboardStats?.(),
//       ]);
//     } catch (error) {
//       console.error("updateCustomerKycStatus error:", error);

//       if (error.response?.status === 429) {
//         setRateLimited(
//           true,
//           error.response?.data?.message ||
//             "Too many admin requests. Please try again later."
//         );
//       } else {
//         const msg =
//           error.response?.data?.message ||
//           "Failed to update customer KYC status";
//         set({ error: msg });
//         toast.error(msg);
//       }
//     }
//   },

// }));



























































































