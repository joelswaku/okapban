// backend/routes/uploadRoutes.js
import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import { uploadSingleImage } from "../middleware/uploadMiddleware.js";
import { uploadImageToCloudinary } from "../controllers/uploadController.js";

const router = express.Router();

// Authenticated users can upload images
router.post("/image", requireAuth, uploadSingleImage, uploadImageToCloudinary);

export default router;



























// // backend/routes/uploadRoutes.js
// import express from "express";
// import { requireAuth } from "../middleware/authMiddleware.js";
// import { uploadSingleImage } from "../middleware/uploadMiddleware.js";
// import { uploadImageToCloudinary } from "../controllers/uploadController.js";

// const router = express.Router();

// // Authenticated users can upload images
// router.post(
//   "/image",
//   requireAuth,
//   uploadSingleImage,
//   uploadImageToCloudinary
// );

// export default router;
