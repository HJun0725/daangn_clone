const Sequelize = require('sequelize');
const { regions, jobCategories, jobPayTypes, jobPeriods, jobStatus } = require('../config/options');

module.exports = class PartTimeJob extends Sequelize.Model {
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
        validate: { notEmpty: { msg: '상세 내용을 입력해 주세요.' } },
      },
      pay_type: {
        type: Sequelize.ENUM(...jobPayTypes),
        allowNull: false,
      },
      pay: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
      },
      work_period: {
        type: Sequelize.ENUM(...jobPeriods),
        allowNull: false,
      },
      work_days: {
        type: Sequelize.STRING(27),
        allowNull: false,
        defaultValue: '',
        get() {
          const value = this.getDataValue('work_days');
          return value ? value.split(',') : [];
        },
        set(list) {
          this.setDataValue('work_days', Array.isArray(list) ? list.join(',') : '');
        },
      },
      work_time: {
        type: Sequelize.STRING(30),
        allowNull: false,
        defaultValue: '',
      },
      job_category: {
        type: Sequelize.STRING(20),
        allowNull: false,
        validate: { isIn: { args: [jobCategories], msg: '하는 일을 목록에서 골라 주세요.' } },
      },
      company: {
        type: Sequelize.STRING(30),
        allowNull: false,
        defaultValue: '',
      },
      region: {
        type: Sequelize.STRING(20),
        allowNull: false,
        validate: { isIn: { args: [regions], msg: '동네를 목록에서 골라 주세요.' } },
      },
      status: {
        type: Sequelize.ENUM(...jobStatus),
        allowNull: false,
        defaultValue: 'open',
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
      modelName: 'PartTimeJob',
      tableName: 'part_time_jobs',
      paranoid: false,
      charset: 'utf8mb4',
      collate: 'utf8mb4_general_ci',
    });
  }

  static associate(db) {
    db.PartTimeJob.belongsTo(db.User, { foreignKey: 'author_id', as: 'author' });
    db.PartTimeJob.hasMany(db.JobApplication, { foreignKey: 'part_time_job_id', onDelete: 'CASCADE' });
    db.PartTimeJob.hasMany(db.ChatRoom, { foreignKey: 'part_time_job_id', onDelete: 'CASCADE' });
  }
};
