module.exports = {
  username: 'root',
  password: '1234',
  database: 'sample',
  host: '127.0.0.1',
  port: 3306,
  dialect: 'mysql',
  timezone: '+09:00',
  logging: process.env.NODE_ENV === 'test' ? false : console.log,
  define: {
    charset: 'utf8mb4',
    collate: 'utf8mb4_general_ci',
  },
};
