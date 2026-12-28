const express = require("express");
const { getSharedSnippet } = require("../controllers/snippetController");

const router = express.Router();

router.get("/:shareId", getSharedSnippet);

module.exports = router;