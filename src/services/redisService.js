const IORedis = require("ioredis");
const config = require("../../config/environment");

// 初始化 Redis 客户端实例
const redisClient = new IORedis({
  host: config.REDIS_HOST,
  port: config.REDIS_PORT,
  // 实际生产环境应配置密码等
});

redisClient.on("connect", () => {
  console.log("✅ Redis client connected successfully.");
});

redisClient.on("error", (err) => {
  console.error("❌ Redis Cache Service Error:", err);
});

module.exports = redisClient;
