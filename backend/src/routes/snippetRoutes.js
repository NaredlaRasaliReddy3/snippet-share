const express = require("express");
const { createSnippet, getMySnippets } = require("../controllers/snippetController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.use(authMiddleware);

router.post("/", createSnippet);
router.get("/", getMySnippets);

module.exports = router;