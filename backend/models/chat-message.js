const Sequelize = require('sequelize');

module.exports = class ChatMessage extends Sequelize.Model {
  static init(sequelize) {
    return super.init({
      content: {
        type: Sequelize.TEXT,
        allowNull: false,
        validate: { notEmpty: { msg: '메시지를 입력해 주세요.' } },
      },
    }, {
      sequelize,
      timestamps: true,
      underscored: true,
      createdAt: 'created_at',
      updatedAt: false,
      modelName: 'ChatMessage',
      tableName: 'chat_messages',
      paranoid: false,
      charset: 'utf8mb4',
      collate: 'utf8mb4_general_ci',
    });
  }

  static associate(db) {
    db.ChatMessage.belongsTo(db.ChatRoom, { foreignKey: 'chat_room_id', onDelete: 'CASCADE' });
    db.ChatMessage.belongsTo(db.User, { foreignKey: 'sender_id' });
  }
};
