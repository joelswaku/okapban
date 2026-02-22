// src/store/useBankAuthStore.js

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { toast } from "react-hot-toast";
import axios from "../lib/axios";
import { useRateLimitStore } from "./useRateLimitStore";

export const useBankAuthStore = create(
  persist(
    (set, get) => ({
      // ===================================
      // 1. STATE PROPERTIES
      // ===================================

      user: null,
      customer: null,
      account: null,

      // UI/App State Flags
      isLoggedIn: false,
      loading: false,
      authUser: false,      // "we have a known user" (might not be logged in)
      checkingAuth: true,   // used on initial app load

      // Verification State
      pendingVerificationEmail: null,


      // ===================================
      // 2. GENERAL UTILITY ACTIONS
      // ===================================

      setAuthUser: (authUser) => set({ authUser }),

      setUserData: ({ user, customer, account }) =>
        set({
          user: user || null,
          customer: customer || null,
          account: account || null,
          isLoggedIn: !!user,
          authUser: !!user,
        }),

      // ===================================
      // 3. CORE AUTHENTICATION FLOW
      // ===================================

      // ---------- CHECK AUTH on refresh (A) ----------
      checkAuth: async (silent = false) => {
        const { setRateLimited } = useRateLimitStore.getState();
        set({ loading: true, checkingAuth: true });

        try {
          const res = await axios.get("/auth/check");
          const { user, customer, account } = res.data || {};

          const isLoggedIn = !!user;

          set({
            user: user || null,
            customer: customer || null,
            account: account || null,
            isLoggedIn,
            authUser: isLoggedIn,
            loading: false,
            checkingAuth: false,
          });

          return isLoggedIn;
        } catch (error) {
          if (error.response?.status === 429) {
            setRateLimited(true);
            set({ loading: false, checkingAuth: false });
            return false;
          }

          // If token is invalid / missing, clear store
          set({
            user: null,
            customer: null,
            account: null,
            isLoggedIn: false,
            authUser: false,
            loading: false,
            checkingAuth: false,
          });

          if (!silent) {
            toast.error(error.response?.data?.message || "Auth check failed");
          }
          return false;
        }
      },

      // ---------- LOGIN (B) ----------
      login: async (email, password) => {
        set({ loading: true });

        try {
          const res = await axios.post("/auth/login", { email, password });
          const { user, customer, account } = res.data || {};

          set({
            user: user || null,
            customer: customer || null,
            account: account || null,
            isLoggedIn: !!user,
            authUser: !!user,
            loading: false,
          });

          toast.success("Logged in successfully!");
          return true;
        } catch (error) {
          console.error("Login error:", error);
          set({ loading: false });
          toast.error(error.response?.data?.message || "Login failed");
          return false;
        }
      },

      // ---------- LOGOUT (C) ----------
      logout: async () => {
        try {
          await axios.post("/auth/logout");
        } catch (err) {
          console.error("Logout error:", err?.message);
        }

        set({
          user: null,
          customer: null,
          account: null,
          isLoggedIn: false,
          authUser: false,
        });

        toast.success("Logged out successfully!");
      },

      // ===================================
      // 4. ACCOUNT LIFECYCLE ACTIONS
      // ===================================

      // ---------- SIGNUP (A) ----------
      signup: async (payload) => {
        set({ loading: true });

        const {
          firstName,
          lastName,
          email,
          password,
          phone,
          dateOfBirth,
          addressLine1,
          city,
          country,
        } = payload || {};

        if (!firstName || !lastName || !email || !password) {
          toast.error("Please fill in all required fields");
          set({ loading: false });
          return false;
        }

        try {
          const res = await axios.post("/auth/signup", {
            firstName,
            lastName,
            email,
            phone,
            dateOfBirth,
            addressLine1,
            city,
            country,
            password,
          });

          const { user, customer, account } = res.data || {};

          set({
            user: user || null,
            customer: customer || null,
            account: account || null,
            isLoggedIn: !!user,
            authUser: !!user,
            pendingVerificationEmail: email,
            loading: false,
          });

          toast.success(
            "Account created. Check your email for the verification code."
          );
          return true;
        } catch (error) {
          console.error("Signup error:", error);
          set({ loading: false });
          toast.error(error.response?.data?.message || "Signup failed");
          return false;
        }
      },

      // ---------- VERIFY EMAIL (B) ----------
      verifyEmail: async (code, emailOverride) => {
        const state = get();
        const email =
          emailOverride ||
          state.pendingVerificationEmail ||
          state.user?.email ||
          "";

        if (!email || !code) {
          toast.error("Email and code are required");
          return false;
        }

        set({ loading: true });

        try {
          await axios.post("/auth/verify-email", { email, code });

          // Best-effort refresh of user data after verification
          try {
            // Use silent=true to prevent toast errors if checkAuth fails post-verify
            await get().checkAuth(true);
          } catch (err) {
            console.error("checkAuth after verifyEmail failed:", err);
          }

          set({ loading: false, pendingVerificationEmail: null });
          toast.success("Email verified successfully!");
          return true;
        } catch (error) {
          console.error("Verify email error:", error);
          set({ loading: false });
          toast.error(
            error.response?.data?.message || "Invalid or expired code"
          );
          return false;
        }
      },

      // ---------- RESEND VERIFICATION (C) ----------
      resendVerificationEmail: async (emailOverride) => {
        const state = get();
        const email =
          emailOverride ||
          state.pendingVerificationEmail ||
          state.user?.email ||
          "";

        if (!email) {
          toast.error("Email is required");
          return false;
        }

        set({ loading: true });

        try {
          await axios.post("/auth/resend-verification-email", { email });
          set({ loading: false });
          toast.success("Verification code resent (if account exists).");
          return true;
        } catch (error) {
          console.error("Resend verification error:", error);
          set({ loading: false });
          toast.error(
            error.response?.data?.message ||
              "Failed to resend verification email"
          );
          return false;
        }
      },

      // ===================================
      // 5. PASSWORD MANAGEMENT
      // ===================================

      // ---------- FORGOT PASSWORD (A) ----------
      forgotPassword: async (email) => {
        if (
          !email ||
          !/^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,63}$/.test(email)
        ) {
          toast.error("Please provide a valid email");
          return false;
        }

        set({ loading: true });

        try {
          await axios.post("/auth/forgot-password", { email });
          set({ loading: false });
          toast.success(
            "If an account exists, a password reset email has been sent."
          );
          return true;
        } catch (error) {
          console.error("Forgot password error:", error);
          set({ loading: false });
          toast.error(
            error.response?.data?.message || "Password reset failed"
          );
          return false;
        }
      },

      // 👉 ALIAS: requestPasswordReset
      requestPasswordReset: async (email) => {
        // just call the same underlying logic
        return await get().forgotPassword(email);
      },

      // ---------- RESET PASSWORD (B) ----------
      resetPassword: async (email, token, newPassword) => {
        if (!email || !token || !newPassword) {
          toast.error("Email, token and new password are required");
          return false;
        }

        if (newPassword.length < 8) {
          toast.error("Password must be at least 8 characters");
          return false;
        }

        set({ loading: true });

        try {
          await axios.post("/auth/reset-password", {
            email,
            token,
            newPassword,
          });
          set({ loading: false });
          toast.success("Password reset successfully!");
          return true;
        } catch (error) {
          console.error("Reset password error:", error);
          set({ loading: false });
          toast.error(
            error.response?.data?.message ||
              "Failed to reset password. Please verify your email or try again."
          );
          return false;
        }
      },

      // ===================================
      // 6. PROTECTED DATA FETCH
      // ===================================

      // ---------- PROFILE ----------
      profile: async () => {
        try {
          const res = await axios.get("/auth/profile");
          const { user, customer, account } = res.data || {};
          set({
            user: user || null,
            customer: customer || null,
            account: account || null,
          });
          return true;
        } catch (error) {
          console.error("Profile fetch error:", error);
          toast.error(error.response?.data?.message || "Profile fetch failed");
          return false;
        }
      },

    }),
    {
      name: "okapi-bank-auth", // key in localStorage
      partialize: (state) => ({
        // Only persist the necessary non-sensitive data needed for hydration
        user: state.user,
        customer: state.customer,
        account: state.account,
        isLoggedIn: state.isLoggedIn,
        authUser: state.authUser,
      }),
    }
  )
);















// // src/store/useBankAuthStore.js
// import { create } from "zustand";
// import { persist } from "zustand/middleware";
// import { toast } from "react-hot-toast";
// import axios from "../lib/axios";
// import { useRateLimitStore } from "./useRateLimitStore";

// export const useBankAuthStore = create(
//   persist(
//     (set, get) => ({
//       user: null,
//       customer: null,
//       account: null,

//       isLoggedIn: false,
//       loading: false,
//       authUser: false,      // “we have a known user”
//       checkingAuth: true,   // used on initial app load

//       pendingVerificationEmail: null,

//       setAuthUser: (authUser) => set({ authUser }),

//       setUserData: ({ user, customer, account }) =>
//         set({
//           user: user || null,
//           customer: customer || null,
//           account: account || null,
//           isLoggedIn: !!user,
//           authUser: !!user,
//         }),

//       // ---------- SIGNUP ----------
//       signup: async (payload) => {
//         set({ loading: true });

//         const {
//           firstName,
//           lastName,
//           email,
//           password,
//           phone,
//           dateOfBirth,
//           addressLine1,
//           city,
//           country,
//         } = payload || {};

//         if (!firstName || !lastName || !email || !password) {
//           toast.error("Please fill in all required fields");
//           set({ loading: false });
//           return false;
//         }

//         try {
//           const res = await axios.post("/auth/signup", {
//             firstName,
//             lastName,
//             email,
//             phone,
//             dateOfBirth,
//             addressLine1,
//             city,
//             country,
//             password,
//           });

//           const { user, customer, account } = res.data || {};

//           set({
//             user: user || null,
//             customer: customer || null,
//             account: account || null,
//             isLoggedIn: !!user,
//             authUser: !!user,
//             pendingVerificationEmail: email,
//             loading: false,
//           });

//           toast.success(
//             "Account created. Check your email for the verification code."
//           );
//           return true;
//         } catch (error) {
//           console.error("Signup error:", error);
//           set({ loading: false });
//           toast.error(error.response?.data?.message || "Signup failed");
//           return false;
//         }
//       },

//       // ---------- LOGIN (staff + customer) ----------
//       login: async (email, password) => {
//         set({ loading: true });

//         try {
//           const res = await axios.post("/auth/login", { email, password });
//           const { user, customer, account } = res.data || {};

//           set({
//             user: user || null,
//             customer: customer || null,
//             account: account || null,
//             isLoggedIn: !!user,
//             authUser: !!user,
//             loading: false,
//           });

//           toast.success("Logged in successfully!");
//           return true;
//         } catch (error) {
//           console.error("Login error:", error);
//           set({ loading: false });
//           toast.error(error.response?.data?.message || "Login failed");
//           return false;
//         }
//       },

//       // ---------- LOGOUT ----------
//       logout: async () => {
//         try {
//           await axios.post("/auth/logout");
//         } catch (err) {
//           console.error("Logout error:", err?.message);
//         }

//         set({
//           user: null,
//           customer: null,
//           account: null,
//           isLoggedIn: false,
//           authUser: false,
//         });

//         toast.success("Logged out successfully!");
//       },

//       // ---------- CHECK AUTH on refresh ----------
//       checkAuth: async (silent = false) => {
//         const { setRateLimited } = useRateLimitStore.getState();
//         set({ loading: true, checkingAuth: true });

//         try {
//           const res = await axios.get("/auth/check");
//           const { user, customer, account } = res.data || {};
//           const isLoggedIn = !!user;

//           set({
//             user: user || null,
//             customer: customer || null,
//             account: account || null,
//             isLoggedIn,
//             authUser: isLoggedIn,
//             loading: false,
//             checkingAuth: false,
//           });

//           return isLoggedIn;
//         } catch (error) {
//           if (error.response?.status === 429) {
//             setRateLimited(true);
//             set({ loading: false, checkingAuth: false });
//             return false;
//           }

//           // If token is invalid / missing, clear store
//           set({
//             user: null,
//             customer: null,
//             account: null,
//             isLoggedIn: false,
//             authUser: false,
//             loading: false,
//             checkingAuth: false,
//           });

//           if (!silent) {
//             toast.error(error.response?.data?.message || "Auth check failed");
//           }
//           return false;
//         }
//       },

//       // ---------- PROFILE ----------
//       profile: async () => {
//         try {
//           const res = await axios.get("/auth/profile");
//           const { user, customer, account } = res.data || {};
//           set({
//             user: user || null,
//             customer: customer || null,
//             account: account || null,
//           });
//           return true;
//         } catch (error) {
//           console.error("Profile fetch error:", error);
//           toast.error(error.response?.data?.message || "Profile fetch failed");
//           return false;
//         }
//       },

//       // ---------- VERIFY EMAIL ----------
//       verifyEmail: async (code, emailOverride) => {
//         const state = get();
//         const email =
//           emailOverride ||
//           state.pendingVerificationEmail ||
//           state.user?.email ||
//           "";

//         if (!email || !code) {
//           toast.error("Email and code are required");
//           return false;
//         }

//         set({ loading: true });

//         try {
//           await axios.post("/auth/verify-email", { email, code });

//           // Best-effort refresh of user data after verification
//           try {
//             await get().checkAuth(true);
//           } catch (err) {
//             console.error("checkAuth after verifyEmail failed:", err);
//           }

//           set({ loading: false, pendingVerificationEmail: null });
//           toast.success("Email verified successfully!");
//           return true;
//         } catch (error) {
//           console.error("Verify email error:", error);
//           set({ loading: false });
//           toast.error(
//             error.response?.data?.message || "Invalid or expired code"
//           );
//           return false;
//         }
//       },

//       // ---------- RESEND VERIFICATION ----------
//       resendVerificationEmail: async (emailOverride) => {
//         const state = get();
//         const email =
//           emailOverride ||
//           state.pendingVerificationEmail ||
//           state.user?.email ||
//           "";

//         if (!email) {
//           toast.error("Email is required");
//           return false;
//         }

//         set({ loading: true });

//         try {
//           await axios.post("/auth/resend-verification-email", { email });
//           set({ loading: false });
//           toast.success("Verification code resent (if account exists).");
//           return true;
//         } catch (error) {
//           console.error("Resend verification error:", error);
//           set({ loading: false });
//           toast.error(
//             error.response?.data?.message ||
//               "Failed to resend verification email"
//           );
//           return false;
//         }
//       },

//       // ---------- FORGOT PASSWORD ----------
//       forgotPassword: async (email) => {
//         if (
//           !email ||
//           !/^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,63}$/.test(email)
//         ) {
//           toast.error("Please provide a valid email");
//           return false;
//         }

//         set({ loading: true });

//         try {
//           await axios.post("/auth/forgot-password", { email });
//           set({ loading: false });
//           toast.success(
//             "If an account exists, a password reset email has been sent."
//           );
//           return true;
//         } catch (error) {
//           console.error("Forgot password error:", error);
//           set({ loading: false });
//           toast.error(
//             error.response?.data?.message || "Password reset failed"
//           );
//           return false;
//         }
//       },

//       // alias
//       requestPasswordReset: async (email) => {
//         return await get().forgotPassword(email);
//       },

//       // ---------- RESET PASSWORD ----------
//       resetPassword: async (email, token, newPassword) => {
//         if (!email || !token || !newPassword) {
//           toast.error("Email, token and new password are required");
//           return false;
//         }

//         if (newPassword.length < 8) {
//           toast.error("Password must be at least 8 characters");
//           return false;
//         }

//         set({ loading: true });

//         try {
//           await axios.post("/auth/reset-password", {
//             email,
//             token,
//             newPassword,
//           });
//           set({ loading: false });
//           toast.success("Password reset successfully!");
//           return true;
//         } catch (error) {
//           console.error("Reset password error:", error);
//           set({ loading: false });
//           toast.error(
//             error.response?.data?.message ||
//               "Failed to reset password. Please verify your email or try again."
//           );
//           return false;
//         }
//       },
//     }),
//     {
//       name: "okapi-bank-auth",
//       partialize: (state) => ({
//         user: state.user,
//         customer: state.customer,
//         account: state.account,
//         isLoggedIn: state.isLoggedIn,
//         authUser: state.authUser,
//       }),
//     }
//   )
// );










































