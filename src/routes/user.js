// src/routes/user.js
const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const authenticateToken = require("../middleware/auth");

// 公开路由
router.post("/login", userController.login);
router.post("/register", userController.register);

// 处理浏览器直接访问 POST 端点的情况（返回友好提示）
router.get("/login", (req, res) => {
  const { error } = require("../common/helper");
  error(res, 405, "Method Not Allowed. Please use POST request to login.", {
    hint: "This endpoint requires POST method with JSON body: { username, password }",
  });
});

router.get("/register", (req, res) => {
  const { error } = require("../common/helper");
  error(res, 405, "Method Not Allowed. Please use POST request to register.", {
    hint: "This endpoint requires POST method with JSON body",
  });
});

// 需要认证的路由
router.get("/profile", authenticateToken, userController.getProfile);
router.get("/status", userController.getServiceStatus); // 使用熔断器

module.exports = router;
