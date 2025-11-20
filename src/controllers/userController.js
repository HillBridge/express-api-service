// src/controllers/userController.js
const jwt = require("jsonwebtoken");
const config = require("../../config/environment");
const { success, error } = require("../common/helper");
const { breaker } = require("../middleware/circuitBreaker");
const { requestLogger } = require("../middleware/logger");
const cacheService = require("../services/cacheService");

// 模拟数据库/服务层
const userService = {
  findUser: (username) => {
    if (username === "admin") {
      return {
        id: 100,
        username,
        role: "admin",
      };
    }
    return null;
  },
  validatePassword: (pass) => pass === "123456",
};

exports.login = async (req, res) => {
  const { username, password } = req.body;

  console.log("login", username, password);

  // 1. 验证用户 (简化处理)
  const user = userService.findUser(username);
  if (!user || !userService.validatePassword(password)) {
    return error(res, 401, "Invalid username or password");
  }

  // 2. 生成 Token
  const payload = { id: user.id, username: user.username, role: user.role };
  const token = jwt.sign(payload, config.JWT_SECRET, {
    expiresIn: config.JWT_EXPIRES_IN,
  });

  // 3. 缓存用户数据
  const expiresInSeconds = 60 * 60; // 1小时
  const userCacheKey = `user:${user.id}`;

  try {
    // 存储用户数据到 Redis，设置与 Token 相同的过期时间
    const userDataToCache = JSON.stringify({
      id: user.id,
      username: user.username,
      role: user.role,
      lastLogin: new Date().toISOString(),
    });
    await cacheService.set(userCacheKey, userDataToCache, expiresInSeconds);
  } catch (cacheErr) {
    // 如果缓存失败，记录日志，但不阻止登录成功 (降级处理)
    console.error(`Error caching user data for ${user.id}:`, cacheErr);
  }

  // 4. 返回成功响应
  success(res, { token, user: payload }, "Login successful");
};

exports.register = (req, res) => {
  // 实际业务逻辑: 数据库写入
  success(res, { userId: 102 }, "Registration successful");
};

exports.getProfile = (req, res) => {
  // req.user 由 auth 中间件挂载
  success(res, req.user, "User profile fetched");
};

// 演示熔断器
exports.getServiceStatus = async (req, res) => {
  const data = "Service health check";

  try {
    // 使用熔断器调用外部服务
    const result = await breaker.fire(data);
    success(
      res,
      { status: "Healthy", details: result },
      "External service is OK."
    );
  } catch (err) {
    // 如果熔断器打开或外部服务失败
    requestLogger.error("Circuit Breaker error", {
      error: err.message,
      circuitState: breaker.opened ? "OPEN" : "CLOSED",
    });
    if (breaker.opened) {
      return error(
        res,
        503,
        "Service Unavailable: External dependency is down (Circuit Open).",
        { breakerState: "OPEN" }
      );
    }
    error(res, 500, "External service call failed.", { error: err.message });
  }
};
