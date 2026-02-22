// src/store/kycStore.js
import { create } from "zustand";
import axios from "../lib/axios";
import { toast } from "react-hot-toast";
import { useRateLimitStore } from "./useRateLimitStore";

export const useKycStore = create((set, get) => ({
  documents: [],
  loading: false,
  uploading: false,
  error: null,

  resetError: () => set({ error: null }),

  // load customer's own docs
  fetchMyDocuments: async () => {
    const { setRateLimited } = useRateLimitStore.getState();
    set({ loading: true, error: null });

    try {
      const res = await axios.get("/kyc/documents");
      const docs = Array.isArray(res.data?.documents)
        ? res.data.documents
        : [];

      set({ documents: docs, loading: false });
    } catch (error) {
      console.error("KYC fetchMyDocuments error:", error);
      set({ loading: false });

      if (error.response?.status === 429) {
        setRateLimited(
          true,
          error.response?.data?.message ||
            "Too many requests. Please try again later."
        );
      } else {
        const msg =
          error.response?.data?.message ||
          "Failed to load your identity documents";
        set({ error: msg });
        toast.error(msg);
      }
    }
  },


  // upload + register a new doc (customer)
  uploadDocument: async ({
    documentType,
    documentNumber,
    issueDate,
    expiryDate,
    frontFile,
    backFile,
  }) => {
    const { setRateLimited } = useRateLimitStore.getState();

    if (!frontFile || !documentType) {
      toast.error("Please select a document type and front image");
      return false;
    }

    set({ uploading: true, error: null });
    // src/store/kycStore.js (inside uploadDocument)


    const uploadImage = async (file) => {
      const formData = new FormData();
      formData.append("file", file);

      const res = await axios.post("/upload/image", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      return res.data?.url || res.data?.secure_url;
    };

    try {
      const frontImageUrl = await uploadImage(frontFile);
      const backImageUrl = backFile ? await uploadImage(backFile) : null;

      await axios.post("/kyc/documents", {
        documentType,
        documentNumber: documentNumber || null,
        issueDate: issueDate || null,
        expiryDate: expiryDate || null,
        frontImageUrl,
        backImageUrl,
      });

      toast.success("Document uploaded, pending verification");

      await get().fetchMyDocuments();
      set({ uploading: false });
      return true;
    } catch (error) {
      console.error("KYC uploadDocument error:", error);
      set({ uploading: false });

      if (error.response?.status === 429) {
        setRateLimited(
          true,
          error.response?.data?.message ||
            "Too many requests. Please try again later."
        );
      } else {
        const msg =
          error.response?.data?.message ||
          "Failed to upload identity document";
        set({ error: msg });
        toast.error(msg);
      }

      return false;
    }
  },
}));









































// // src/store/kycStore.js
// import { create } from "zustand";
// import axios from "../lib/axios";
// import { toast } from "react-hot-toast";
// import { useRateLimitStore } from "./useRateLimitStore";

// export const useKycStore = create((set, get) => ({
//   documents: [],
//   loading: false,
//   uploading: false,
//   error: null,

//   resetError: () => set({ error: null }),

//   // load customer's own docs
//   fetchMyDocuments: async () => {
//     const { setRateLimited } = useRateLimitStore.getState();
//     set({ loading: true, error: null });

//     try {
//       const res = await axios.get("/kyc/documents");
//       const docs = Array.isArray(res.data?.documents)
//         ? res.data.documents
//         : [];

//       set({ documents: docs, loading: false });
//     } catch (error) {
//       console.error("KYC fetchMyDocuments error:", error);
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
//           "Failed to load your identity documents";
//         set({ error: msg });
//         toast.error(msg);
//       }
//     }
//   },

//   // upload + register a new doc
//   uploadDocument: async ({
//     documentType,
//     documentNumber,
//     issueDate,
//     expiryDate,
//     frontFile,
//     backFile,
//   }) => {
//     const { setRateLimited } = useRateLimitStore.getState();

//     if (!frontFile || !documentType) {
//       toast.error("Please select a document type and front image");
//       return;
//     }

//     set({ uploading: true, error: null });

//     // Helper to upload to Cloudinary through your backend (/upload/image)
//     const uploadImage = async (file) => {
//       const formData = new FormData();
//       formData.append("file", file);

//       const res = await axios.post("/upload/image", formData, {
//         headers: { "Content-Type": "multipart/form-data" },
//       });

//       // adapt to your upload controller's response
//       return res.data?.url || res.data?.secure_url;
//     };

//     try {
//       const frontImageUrl = await uploadImage(frontFile);
//       const backImageUrl = backFile ? await uploadImage(backFile) : null;

//       await axios.post("/kyc/documents", {
//         documentType,
//         documentNumber: documentNumber || null,
//         issueDate: issueDate || null,
//         expiryDate: expiryDate || null,
//         frontImageUrl,
//         backImageUrl,
//       });

//       toast.success("Document uploaded, pending verification");

//       // refresh list
//       await get().fetchMyDocuments();

//       set({ uploading: false });
//     } catch (error) {
//       console.error("KYC uploadDocument error:", error);
//       set({ uploading: false });

//       if (error.response?.status === 429) {
//         setRateLimited(
//           true,
//           error.response?.data?.message ||
//             "Too many requests. Please try again later."
//         );
//       } else {
//         const msg =
//           error.response?.data?.message ||
//           "Failed to upload identity document";
//         set({ error: msg });
//         toast.error(msg);
//       }
//     }
//   },
// }));
