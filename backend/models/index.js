const Sequelize = require('sequelize');
const User = require('./user');
const BuySell = require('./buy-sell');
const BuySellLike = require('./buy-sell-like');
const UsedCar = require('./used-car');
const PartTimeJob = require('./part-time-job');
const JobApplication = require('./job-application');
const ChatRoom = require('./chat-room');
const ChatMessage = require('./chat-message');

const config = require('../config/config');

const sequelize = new Sequelize(
  config.database, config.username, config.password, config,
);

const db = {
  sequelize,
  User,
  BuySell,
  BuySellLike,
  UsedCar,
  PartTimeJob,
  JobApplication,
  ChatRoom,
  ChatMessage,
};

User.init(sequelize);
BuySell.init(sequelize);
BuySellLike.init(sequelize);
UsedCar.init(sequelize);
PartTimeJob.init(sequelize);
JobApplication.init(sequelize);
ChatRoom.init(sequelize);
ChatMessage.init(sequelize);

User.associate(db);
BuySell.associate(db);
BuySellLike.associate(db);
UsedCar.associate(db);
PartTimeJob.associate(db);
JobApplication.associate(db);
ChatRoom.associate(db);
ChatMessage.associate(db);

module.exports = db;
