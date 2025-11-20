// src/middleware/rateLimiter.js
const rateLimit = require("express-rate-limit");
const { RedisStore } = require("rate-limit-redis");
const redisClient = require("../services/redisService");

// 2. 配置限流器
const apiLimiter = rateLimit({
  // 存储方式使用 Redis Store
  store: new RedisStore({
    sendCommand: (command, ...args) => redisClient.call(command, ...args),
  }),

  // 策略：每个 IP 地址
  windowMs: 1 * 60 * 1000, // 15 分钟
  max: 100, // 15 分钟内最多 100 个请求
  message: {
    code: 429,
    message: "Too many requests, please try again after 15 minutes.",
  },
  standardHeaders: true, // 返回速率限制信息在 header 中
  legacyHeaders: false,
});

module.exports = apiLimiter;
