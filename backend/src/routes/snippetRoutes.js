const express = require("express");
const {
  createSnippet,
  getMySnippets,
  getSnippetById,
  updateSnippet,
  deleteSnippet,
  getVersions,
  getVersion,
  restoreVersion,
} = require("../controllers/snippetController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.use(authMiddleware);

router.post("/", createSnippet);
router.get("/", getMySnippets);
router.get("/:id", getSnippetById);
router.put("/:id", updateSnippet);
router.delete("/:id", deleteSnippet);

router.get("/:id/versions", getVersions);
router.get("/:id/versions/:versionNumber", getVersion);
router.post("/:id/versions/:versionNumber/restore", restoreVersion);

module.exports = router;