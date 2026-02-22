import multer from "multer";

export function notFound(req, res, next) {
    res.status(404).json({ message: "Route not found" });
  }
  


  // backend/middleware/errorHandler.js


export function errorHandler(err, req, res, next) {
  // ⬇️ Handle Multer file-size errors nicely
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        message: "Image too large. Max size is 5MB. Please upload a smaller file.",
      });
    }

    return res.status(400).json({ message: err.message });
  }

  console.error(err);

  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  res.status(statusCode).json({
    message: err.message || "Internal server error",
  });
}
