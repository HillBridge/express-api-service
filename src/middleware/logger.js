// src/middleware/logger.js
const winston = require("winston");

// 配置 Winston
const requestLogger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: "logs/combined.log" }),
  ],
});

// 请求日志中间件
const loggerMiddleware = (req, res, next) => {
  const startTime = Date.now();

  console.log("loggerMiddleware");

  // 记录请求
  requestLogger.info("Request received", {
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    body: req.body,
  });

  // 记录响应 (在响应结束后)
  res.on("finish", () => {
    const duration = Date.now() - startTime;
    requestLogger.info("Request finished", {
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      duration: `${duration}ms`,
      userId: req.user ? req.user.id : "N/A", // 如果已认证
    });
  });

  next();
};

module.exports = { loggerMiddleware, requestLogger };
