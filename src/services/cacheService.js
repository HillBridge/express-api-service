// src/services/cacheService.js
const redisClient = require("./redisService");

module.exports = {
  // 设置键值和过期时间 (秒)
  set: (key, value, expiryInSeconds) => {
    // 使用 NX 选项确保只有在键不存在时才设置，防止覆盖
    // 使用 EX 选项设置过期时间
    return redisClient.set(key, value, "EX", expiryInSeconds);
  },
  // 获取键值
  get: (key) => {
    return redisClient.get(key);
  },
  // 删除键
  del: (key) => {
    return redisClient.del(key);
  },
  // 将 Token 加入黑名单 (用于登出操作)
  addToBlacklist: (token, expiryInSeconds) => {
    // 使用 token 本身作为 key，值设为 1 或 'true'
    return redisClient.set(`blacklist:${token}`, "true", "EX", expiryInSeconds);
  },
  // 检查 Token 是否在黑名单中
  isBlacklisted: (token) => {
    return redisClient.exists(`blacklist:${token}`);
  },
};
