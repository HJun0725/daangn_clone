const Sequelize = require('sequelize');
const { regions, buySellCategories, buySellStatus } = require('../config/options');

module.exports = class BuySell extends Sequelize.Model {
  static init(sequelize) {
    return super.init({
      title: {
        type: Sequelize.STRING(60),
        allowNull: false,
        validate: { notEmpty: { msg: '제목을 입력해 주세요.' } },
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: false,
        validate: { notEmpty: { msg: '설명을 입력해 주세요.' } },
      },
      price: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        validate: { isInt: { msg: '가격은 숫자로 입력해 주세요.' }, min: { args: [0], msg: '가격은 0 이상이어야 해요.' } },
      },
      category: {
        type: Sequelize.STRING(30),
        allowNull: false,
        validate: { isIn: { args: [buySellCategories], msg: '카테고리를 목록에서 골라 주세요.' } },
      },
      region: {
        type: Sequelize.STRING(20),
        allowNull: false,
        validate: { isIn: { args: [regions], msg: '동네를 목록에서 골라 주세요.' } },
      },
      status: {
        type: Sequelize.ENUM(...buySellStatus),
        allowNull: false,
        defaultValue: 'selling',
      },
      view_count: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
    }, {
      sequelize,
      timestamps: true,
      underscored: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      modelName: 'BuySell',
      tableName: 'buy_sells',
      paranoid: false,
      charset: 'utf8mb4',
      collate: 'utf8mb4_general_ci',
    });
  }

  static associate(db) {
    db.BuySell.belongsTo(db.User, { foreignKey: 'author_id', as: 'author' });
    db.BuySell.hasMany(db.BuySellLike, { foreignKey: 'buy_sell_id', onDelete: 'CASCADE' });
    db.BuySell.hasMany(db.ChatRoom, { foreignKey: 'buy_sell_id', onDelete: 'CASCADE' });
  }
};
