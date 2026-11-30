const Sequelize = require('sequelize');
const { regions } = require('../config/options');

module.exports = class User extends Sequelize.Model {
  static init(sequelize) {
    return super.init({
      kakao_id: {
        type: Sequelize.STRING(30),
        allowNull: false,
        unique: true,
      },
      nickname: {
        type: Sequelize.STRING(20),
        allowNull: false,
        validate: { len: { args: [2, 12], msg: '닉네임은 2~12자로 입력해 주세요.' } },
      },
      profile_image_url: {
        type: Sequelize.STRING(500),
        allowNull: true,
      },
      region: {
        type: Sequelize.STRING(20),
        allowNull: true,
        validate: { isIn: { args: [regions], msg: '동네를 목록에서 골라 주세요.' } },
      },
      manner_temp: {
        type: Sequelize.DECIMAL(4, 1),
        allowNull: false,
        defaultValue: 36.5,
        get() {
          return Number(this.getDataValue('manner_temp'));
        },
      },
    }, {
      sequelize,
      timestamps: true,
      underscored: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      modelName: 'User',
      tableName: 'users',
      paranoid: false,
      charset: 'utf8mb4',
      collate: 'utf8mb4_general_ci',
    });
  }

  static associate(db) {
    db.User.hasMany(db.BuySell, { foreignKey: 'author_id' });
    db.User.hasMany(db.UsedCar, { foreignKey: 'author_id' });
    db.User.hasMany(db.PartTimeJob, { foreignKey: 'author_id' });
    db.User.hasMany(db.BuySellLike, { foreignKey: 'user_id' });
    db.User.hasMany(db.JobApplication, { foreignKey: 'user_id' });
  }
};
