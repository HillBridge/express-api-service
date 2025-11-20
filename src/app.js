// src/app.js
const express = require("express");
const helmet = require("helmet");
const bodyParser = require("body-parser");

const config = require("../config/environment");
const { loggerMiddleware } = require("./middleware/logger");
const apiLimiter = require("./middleware/rateLimiter");
const { breakerMiddleware } = require("./middleware/circuitBreaker");
const apiRoutes = require("./routes/api");
const { error } = require("./common/helper");

const app = express();

// --- 🛡️ 网关和安全中间件 (洋葱模型最外层) ---

// 1. 安全防护 (Helmet: 设置各种 HTTP Headers 保护)
app.use(helmet());

// 2. 请求日志
app.use(loggerMiddleware);

// 3. 限流 (应用到所有 /api 路由)
app.use("/api", apiLimiter);

// 4. 解析请求体
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// 5. 熔断器实例挂载 (在路由中调用)
app.use(breakerMiddleware);

// --- 🔗 路由分发 ---
app.use("/api", apiRoutes);

// --- 统一错误处理中间件 (洋葱模型最内层) ---

// 404 错误处理
app.use((req, res, next) => {
  error(res, 404, "API endpoint not found.");
});

// 全局错误捕获 (必须有四个参数)
app.use((err, req, res, next) => {
  // 记录详细错误日志
  const { requestLogger } = require("./middleware/logger");
  requestLogger.error("Uncaught Server Error", {
    status: err.status || 500,
    message: err.message,
    stack: config.NODE_ENV === "development" ? err.stack : undefined, // 生产环境不暴露堆栈
  });

  // 返回统一的 500 响应
  error(
    res,
    err.status || 500,
    "Internal Server Error",
    config.NODE_ENV === "development" ? err.message : undefined
  );
});

module.exports = app;
