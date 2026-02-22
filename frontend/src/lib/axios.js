// src/lib/axios.js
import axios from "axios";
import { useRateLimitStore } from "../store/useRateLimitStore";

const instance = axios.create({

  baseURL:  import.meta.env.MODE === "development" ? "http://localhost:5000/api" : "/api",

  withCredentials: true, // needed for cookie-based auth (okapi_token)
});

instance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 429) {
      const { setRateLimited } = useRateLimitStore.getState();
      const msg =
        error.response?.data?.message || "Too many requests. Please try later.";
      setRateLimited(true, msg);
    }

    return Promise.reject(error);
  }
);

export default instance;
