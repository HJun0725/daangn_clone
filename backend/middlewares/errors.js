const { ValidationError, UniqueConstraintError } = require('sequelize');

exports.apiNotFound = (req, res) => {
  res.status(404).json({ detail: '요청한 주소를 찾을 수 없어요.' });
};

exports.errorHandler = (err, req, res, next) => {
  if (err instanceof UniqueConstraintError) return res.status(409).json({ detail: '이미 처리된 요청이에요.' });
  if (err instanceof ValidationError) return res.status(400).json({ detail: err.errors[0].message });

  console.error(err);
  return res.status(err.status || 500).json({ detail: err.status ? err.message : '서버에서 문제가 생겼어요.' });
};
