// src/common/helper.js

/** 统一成功响应 */
const success = (res, data, message = "Success") => {
  res.status(200).json({
    code: 0,
    message,
    data: data || null,
  });
};

/** 统一错误响应 */
const error = (res, status, message, details = null) => {
  // 确保 status 是标准的 HTTP 错误码
  const httpStatus = status >= 400 && status < 600 ? status : 500;

  res.status(httpStatus).json({
    code: httpStatus, // 错误码使用 HTTP 状态码
    message: message || "An unexpected error occurred.",
    details: details,
  });
};

module.exports = { success, error };
