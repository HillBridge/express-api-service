// src/routes/api.js
const express = require("express");
const router = express.Router();

const userRoutes = require("./user");

// 示例: 公共/无需认证的路由
router.get("/", (req, res) => {
  res.send({ message: "Welcome to the Express API Gateway" });
});

// 注册用户相关路由
router.use("/users", userRoutes);

module.exports = router;
