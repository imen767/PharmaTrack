const express = require("express");
const router = express.Router();
const requireAuth = require("../middlewares/requireAuth");
const roleAuth = require("../middlewares/roleAuth");

const {
  createProduct,
  getProducts
} = require("../controllers/productController");


router.get("/",requireAuth, getProducts);
router.post("/", requireAuth, roleAuth(["ADMIN"]), createProduct);

module.exports = router;
