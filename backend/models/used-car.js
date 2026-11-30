const Sequelize = require('sequelize');
const { regions, carBrands, carFuels, carStatus } = require('../config/options');

module.exports = class UsedCar extends Sequelize.Model {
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
        validate: { isInt: { msg: '가격은 숫자로 입력해 주세요.' } },
      },
      brand: {
        type: Sequelize.STRING(20),
        allowNull: false,
        validate: { isIn: { args: [carBrands], msg: '제조사를 목록에서 골라 주세요.' } },
      },
      year: {
        type: Sequelize.SMALLINT.UNSIGNED,
        allowNull: false,
        validate: { min: { args: [1980], msg: '연식은 1980년 이후여야 해요.' } },
      },
      mileage: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
      },
      fuel: {
        type: Sequelize.ENUM(...carFuels),
        allowNull: false,
      },
      region: {
        type: Sequelize.STRING(20),
        allowNull: false,
        validate: { isIn: { args: [regions], msg: '동네를 목록에서 골라 주세요.' } },
      },
      status: {
        type: Sequelize.ENUM(...carStatus),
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
      modelName: 'UsedCar',
      tableName: 'used_cars',
      paranoid: false,
      charset: 'utf8mb4',
      collate: 'utf8mb4_general_ci',
    });
  }

  static associate(db) {
    db.UsedCar.belongsTo(db.User, { foreignKey: 'author_id', as: 'author' });
    db.UsedCar.hasMany(db.ChatRoom, { foreignKey: 'used_car_id', onDelete: 'CASCADE' });
  }
};
