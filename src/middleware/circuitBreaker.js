// src/middleware/circuitBreaker.js
const CircuitBreaker = require("opossum");

// 模拟一个高失败率的外部服务调用函数
const unreliableService = async (data) => {
  if (Math.random() < 0.8) {
    // 80% 失败率
    throw new Error("External service is down or slow!");
  }
  return `Response from external service with data: ${data}`;
};

// 熔断器配置
const options = {
  timeout: 3000, // 如果调用时间超过 3s，视为失败
  errorThresholdPercentage: 50, // 失败率达到 50% 时，断路器打开
  resetTimeout: 15000, // 15s 后尝试关闭断路器 (Half-Open)
};

// 创建熔断器实例
const breaker = new CircuitBreaker(unreliableService, options);

// 监听熔断器的状态变化
breaker.on("open", () =>
  console.log("CIRCUIT OPEN! External service is failing.")
);
breaker.on("halfOpen", () =>
  console.log("CIRCUIT HALF-OPEN! Trying to close.")
);
breaker.on("close", () =>
  console.log("CIRCUIT CLOSED! External service recovered.")
);

// 熔断器中间件 (注意: 熔断器通常包装在 Service 层，此处为了演示作为中间件)
const breakerMiddleware = (req, res, next) => {
  req.breaker = breaker; // 将熔断器实例挂载到 req 上
  next();
};

module.exports = { breaker, breakerMiddleware };
