// src/server.js
const app = require("./app");
const config = require("../config/environment");
const { requestLogger } = require("./middleware/logger");

// 模拟数据库和 Redis 连接 (实际应用中应在此处初始化连接)
// const dbConnection = require('./database/connection');
// dbConnection.connect();
// requestLogger.info("Database and Redis connections initialized...");

// 启动服务器
const server = app.listen(config.PORT, () => {
  // requestLogger.info(
  //   `Server running on port ${config.PORT} in ${config.NODE_ENV} mode.`
  // );
  console.log(`🚀 Server listening at http://localhost:${config.PORT}`);
});

// 优雅关闭
process.on("SIGTERM", () => {
  requestLogger.warn("SIGTERM signal received: closing HTTP server");
  server.close(() => {
    requestLogger.warn("HTTP server closed.");
    process.exit(0);
  });
});
