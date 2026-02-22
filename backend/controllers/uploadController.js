// backend/controllers/uploadController.js
import cloudinary from "../config/cloudinary.js";
import fs from "fs/promises";

export async function uploadImageToCloudinary(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const filePath = req.file.path;

    // ✅ check size before uploading
    const stats = await fs.stat(filePath);
    if (!stats.size) {
      console.error("uploadImageToCloudinary: file is empty:", filePath);
      await fs.unlink(filePath).catch(() => {});
      return res.status(400).json({ message: "Uploaded file is empty" });
    }

    const result = await cloudinary.uploader.upload(filePath, {
      folder: "okapi-bank/kyc",
    });

    // ✅ remove temp file
    await fs.unlink(filePath).catch(() => {});

    return res.status(201).json({
      url: result.secure_url,
      public_id: result.public_id,
    });
  } catch (err) {
    console.error("uploadImageToCloudinary error:", err);
    return res.status(500).json({ message: "Failed to upload image" });
  }
}
































// // backend/controllers/uploadController.js
// import cloudinary from "../config/cloudinary.js";

// /**
//  * This controller expects:
//  *  - req.file from multer (uploadSingleImage)
//  * Responds with:
//  *  { url: "https://res.cloudinary.com/..." }
//  */
// export async function uploadImageToCloudinary(req, res) {
//   try {
//     if (!req.file) {
//       return res.status(400).json({ message: "No file uploaded" });
//     }

//     const filePath = req.file.path;

//     const result = await cloudinary.uploader.upload(filePath, {
//       folder: "okapi-bank/kyc",
//     });

//     return res.status(201).json({
//       url: result.secure_url,
//       public_id: result.public_id,
//     });
//   } catch (err) {
//     console.error("uploadImageToCloudinary error:", err);
//     return res.status(500).json({ message: "Failed to upload image" });
//   }
// }







