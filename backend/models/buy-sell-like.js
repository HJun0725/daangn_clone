const Sequelize = require('sequelize');

module.exports = class BuySellLike extends Sequelize.Model {
  static init(sequelize) {
    return super.init({
      user_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
      },
      buy_sell_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
      },
    }, {
      sequelize,
      timestamps: true,
      underscored: true,
      createdAt: 'created_at',
      updatedAt: false,
      modelName: 'BuySellLike',
      tableName: 'buy_sell_likes',
      paranoid: false,
      charset: 'utf8mb4',
      collate: 'utf8mb4_general_ci',
    });
  }

  static associate(db) {
    db.BuySellLike.belongsTo(db.User, { foreignKey: 'user_id', onDelete: 'CASCADE' });
    db.BuySellLike.belongsTo(db.BuySell, { foreignKey: 'buy_sell_id', onDelete: 'CASCADE' });
  }
};
