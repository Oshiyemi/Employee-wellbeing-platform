import path from "node:path";
import multer from "multer";
import { Router } from "express";
import { authenticate, requireRole } from "../../middleware/auth";
import { ensureDirectory } from "../../utils/fs";
import { createWellbeingEntry, history, overview, recommendations } from "./wellbeing.controller";

const uploadDirectory = path.join(process.cwd(), "tmp", "uploads");

ensureDirectory(uploadDirectory);

const upload = multer({
  dest: uploadDirectory,
  limits: {
    fileSize: 20 * 1024 * 1024
  },
  fileFilter: (_req, file, callback) => {
    if (file.mimetype.startsWith("image/") || file.mimetype.startsWith("video/")) {
      callback(null, true);
      return;
    }

    callback(new Error("Only image and video files are supported"));
  }
});

export const wellbeingRouter = Router();

wellbeingRouter.use(authenticate, requireRole("employee"));
wellbeingRouter.get("/overview", overview);
wellbeingRouter.get("/history", history);
wellbeingRouter.get("/recommendations", recommendations);
wellbeingRouter.post("/check-ins", upload.single("media"), createWellbeingEntry);
