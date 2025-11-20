// src/__tests__/user.test.js
const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../app");

// Mock 依赖

jest.mock("../services/redisService");
jest.mock("../services/cacheService");
jest.mock("../middleware/logger", () => ({
  loggerMiddleware: (req, res, next) => next(),
  requestLogger: {
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
  },
}));
jest.mock("../middleware/rateLimiter", () => (req, res, next) => next());
jest.mock("../middleware/circuitBreaker", () => ({
  breakerMiddleware: (req, res, next) => next(),
  breaker: {
    fire: jest.fn().mockResolvedValue("Service OK"),
    opened: false,
  },
}));

const redisService = require("../services/redisService");

beforeAll(() => {
  redisService.connect();
});

afterAll(() => {
  redisService.disconnect();
});

const cacheService = require("../services/cacheService");
const config = require("../../config/environment");

describe("用户接口测试", () => {
  // 在每个测试前重置 mock
  beforeEach(() => {
    jest.clearAllMocks();
    // 设置默认的 cacheService mock
    cacheService && (cacheService.set = jest.fn().mockResolvedValue("OK"));
  });

  describe("POST /api/users/login - 登录接口", () => {
    it("应该成功登录并返回 token", async () => {
      const response = await request(app)
        .post("/api/users/login")
        .send({
          username: "admin",
          password: "123456",
        })
        .expect(200);

      expect(response.body).toHaveProperty("code", 0);
      expect(response.body).toHaveProperty("message", "Login successful");
      expect(response.body.data).toHaveProperty("token");
      expect(response.body.data).toHaveProperty("user");
      expect(response.body.data.user).toHaveProperty("id");
      expect(response.body.data.user).toHaveProperty("username", "admin");
      expect(response.body.data.user).toHaveProperty("role", "admin");

      // 验证 token 是否有效
      const decoded = jwt.verify(response.body.data.token, config.JWT_SECRET);
      expect(decoded).toHaveProperty("id");
      expect(decoded).toHaveProperty("username", "admin");
      expect(decoded).toHaveProperty("role", "admin");

      // 验证缓存服务被调用
      expect(cacheService && cacheService.set).toHaveBeenCalled();
    });

    it("应该拒绝错误的用户名", async () => {
      const response = await request(app)
        .post("/api/users/login")
        .send({
          username: "wronguser",
          password: "123456",
        })
        .expect(401);

      console.log(response.body);

      expect(response.body).toHaveProperty("code", 401);
      expect(response.body).toHaveProperty(
        "message",
        "Invalid username or password"
      );
    });

    it("应该拒绝错误的密码", async () => {
      const response = await request(app)
        .post("/api/users/login")
        .send({
          username: "admin",
          password: "wrongpassword",
        })
        .expect(401);

      expect(response.body).toHaveProperty("code", 401);
      expect(response.body).toHaveProperty(
        "message",
        "Invalid username or password"
      );
    });

    it("应该处理缺少用户名的情况", async () => {
      const response = await request(app)
        .post("/api/users/login")
        .send({
          password: "123456",
        })
        .expect(401);

      expect(response.body).toHaveProperty("code", 401);
    });

    it("应该处理缺少密码的情况", async () => {
      const response = await request(app)
        .post("/api/users/login")
        .send({
          username: "admin",
        })
        .expect(401);

      expect(response.body).toHaveProperty("code", 401);
    });

    it("应该处理空请求体", async () => {
      const response = await request(app)
        .post("/api/users/login")
        .send({})
        .expect(401);

      expect(response.body).toHaveProperty("code", 401);
    });

    it("应该在缓存失败时仍然允许登录（降级处理）", async () => {
      // Mock 缓存服务抛出错误
      cacheService.set = jest
        .fn()
        .mockRejectedValue(new Error("Redis connection failed"));

      const response = await request(app)
        .post("/api/users/login")
        .send({
          username: "admin",
          password: "123456",
        })
        .expect(200);

      // 即使缓存失败，登录仍然应该成功
      expect(response.body).toHaveProperty("code", 0);
      expect(response.body.data).toHaveProperty("token");
    });
  });

  describe("POST /api/users/register - 注册接口", () => {
    it("应该成功注册", async () => {
      const response = await request(app)
        .post("/api/users/register")
        .send({
          username: "newuser",
          password: "password123",
          email: "newuser@example.com",
        })
        .expect(200);

      expect(response.body).toHaveProperty("code", 0);
      expect(response.body).toHaveProperty(
        "message",
        "Registration successful"
      );
      expect(response.body.data).toHaveProperty("userId", 102);
    });

    it("应该处理空请求体", async () => {
      const response = await request(app)
        .post("/api/users/register")
        .send({})
        .expect(200);

      // 当前实现不验证输入，所以空请求体也会成功
      expect(response.body).toHaveProperty("code", 0);
    });
  });

  describe("GET /api/users/profile - 获取个人信息接口", () => {
    let validToken;

    beforeEach(() => {
      // 生成有效的 token
      const payload = {
        id: 100,
        username: "admin",
        role: "admin",
      };
      validToken = jwt.sign(payload, config.JWT_SECRET, {
        expiresIn: config.JWT_EXPIRES_IN,
      });
    });

    it("应该成功获取个人信息（使用有效 token）", async () => {
      const response = await request(app)
        .get("/api/users/profile")
        .set("Authorization", `Bearer ${validToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("code", 0);
      expect(response.body).toHaveProperty("message", "User profile fetched");
      expect(response.body.data).toHaveProperty("id", 100);
      expect(response.body.data).toHaveProperty("username", "admin");
      expect(response.body.data).toHaveProperty("role", "admin");
    });

    it("应该拒绝没有 token 的请求", async () => {
      const response = await request(app).get("/api/users/profile").expect(401);

      expect(response.body).toHaveProperty("code", 401);
      expect(response.body).toHaveProperty("message", "Access Token required");
    });

    it("应该拒绝无效的 token", async () => {
      const invalidToken = "invalid.token.here";

      const response = await request(app)
        .get("/api/users/profile")
        .set("Authorization", `Bearer ${invalidToken}`)
        .expect(403);

      expect(response.body).toHaveProperty("code", 403);
      expect(response.body).toHaveProperty(
        "message",
        "Invalid or expired Token"
      );
    });

    it("应该拒绝过期的 token", async () => {
      // 生成一个已过期的 token
      const expiredPayload = {
        id: 100,
        username: "admin",
        role: "admin",
      };
      const expiredToken = jwt.sign(expiredPayload, config.JWT_SECRET, {
        expiresIn: "-1h", // 已过期
      });

      const response = await request(app)
        .get("/api/users/profile")
        .set("Authorization", `Bearer ${expiredToken}`)
        .expect(403);

      expect(response.body).toHaveProperty("code", 403);
      expect(response.body).toHaveProperty(
        "message",
        "Invalid or expired Token"
      );
    });

    it("应该拒绝格式错误的 Authorization header", async () => {
      const response = await request(app)
        .get("/api/users/profile")
        .set("Authorization", "InvalidFormat")
        .expect(401);

      expect(response.body).toHaveProperty("code", 401);
    });

    it("应该拒绝没有 Bearer 前缀的 token", async () => {
      const response = await request(app)
        .get("/api/users/profile")
        .set("Authorization", validToken)
        .expect(401);

      expect(response.body).toHaveProperty("code", 401);
    });
  });

  describe("GET /api/users/login - 方法不允许测试", () => {
    it("应该返回 405 当使用 GET 方法访问登录接口", async () => {
      const response = await request(app).get("/api/users/login").expect(405);

      expect(response.body).toHaveProperty("code", 405);
      expect(response.body).toHaveProperty(
        "message",
        "Method Not Allowed. Please use POST request to login."
      );
      expect(response.body.details).toHaveProperty("hint");
    });
  });

  describe("GET /api/users/register - 方法不允许测试", () => {
    it("应该返回 405 当使用 GET 方法访问注册接口", async () => {
      const response = await request(app)
        .get("/api/users/register")
        .expect(405);

      expect(response.body).toHaveProperty("code", 405);
      expect(response.body).toHaveProperty(
        "message",
        "Method Not Allowed. Please use POST request to register."
      );
    });
  });
});
