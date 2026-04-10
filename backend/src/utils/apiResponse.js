exports.success = (res, data, statusCode = 200, meta = {}) =>
  res.status(statusCode).json({ success: true, data, ...meta });

exports.paginated = (res, data, page, limit, total) =>
  res.json({ success: true, data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });

exports.error = (res, message, statusCode = 400) =>
  res.status(statusCode).json({ success: false, message });
