// src/middleware/auth.js
const jwt = require("jsonwebtoken");
const config = require("../../config/environment");
const { error } = require("../common/helper"); // 引入统一错误处理

// 验证 JWT Token 的中间件
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  // 格式: Bearer TOKEN
  const token = authHeader && authHeader.split(" ")[1];

  if (token == null) {
    return error(res, 401, "Access Token required");
  }

  jwt.verify(token, config.JWT_SECRET, (err, user) => {
    if (err) {
      // Token 过期或无效
      return error(res, 403, "Invalid or expired Token");
    }

    // 验证成功，将用户信息挂载到 req 上
    req.user = user;
    next();
  });
};

module.exports = authenticateToken;
