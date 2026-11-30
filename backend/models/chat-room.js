const Sequelize = require('sequelize');

module.exports = class ChatRoom extends Sequelize.Model {
  static init(sequelize) {
    return super.init({
      buyer_last_read_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      seller_last_read_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
    }, {
      sequelize,
      timestamps: true,
      underscored: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      modelName: 'ChatRoom',
      tableName: 'chat_rooms',
      paranoid: false,
      charset: 'utf8mb4',
      collate: 'utf8mb4_general_ci',
    });
  }

  static associate(db) {
    db.ChatRoom.belongsTo(db.BuySell, { foreignKey: 'buy_sell_id', as: 'buy_sell', onDelete: 'CASCADE' });
    db.ChatRoom.belongsTo(db.UsedCar, { foreignKey: 'used_car_id', as: 'used_car', onDelete: 'CASCADE' });
    db.ChatRoom.belongsTo(db.PartTimeJob, { foreignKey: 'part_time_job_id', as: 'part_time_job', onDelete: 'CASCADE' });
    db.ChatRoom.belongsTo(db.User, { foreignKey: 'buyer_id', as: 'buyer' });
    db.ChatRoom.belongsTo(db.User, { foreignKey: 'seller_id', as: 'seller' });
    db.ChatRoom.hasMany(db.ChatMessage, { foreignKey: 'chat_room_id', onDelete: 'CASCADE' });
  }
};
