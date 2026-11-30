const Sequelize = require('sequelize');

module.exports = class JobApplication extends Sequelize.Model {
  static init(sequelize) {
    return super.init({
      message: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
    }, {
      sequelize,
      timestamps: true,
      underscored: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      modelName: 'JobApplication',
      tableName: 'job_applications',
      paranoid: false,
      charset: 'utf8mb4',
      collate: 'utf8mb4_general_ci',
      indexes: [{ unique: true, fields: ['part_time_job_id', 'user_id'] }],
    });
  }

  static associate(db) {
    db.JobApplication.belongsTo(db.PartTimeJob, { foreignKey: 'part_time_job_id', onDelete: 'CASCADE' });
    db.JobApplication.belongsTo(db.User, { foreignKey: 'user_id', as: 'user', onDelete: 'CASCADE' });
  }
};
