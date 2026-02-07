module.exports = (sequelize, DataTypes) => {
  const Event = sequelize.define('Event', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    startDate: {
      type: DataTypes.DATE,
      allowNull: false,
      field: 'start_date'
    },
    endDate: {
      type: DataTypes.DATE,
      allowNull: false,
      field: 'end_date'
    },
    allDay: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      field: 'all_day'
    },
    color: {
      type: DataTypes.STRING,
      defaultValue: '#1976d2'
    },
    location: {
      type: DataTypes.STRING,
      allowNull: true
    },
    eventType: {
      type: DataTypes.ENUM('meeting', 'deadline', 'reminder', 'other'),
      defaultValue: 'other',
      field: 'event_type'
    },
    createdBy: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'created_by',
      references: {
        model: 'users',
        key: 'id'
      }
    },
    teamId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'team_id',
      references: {
        model: 'teams',
        key: 'id'
      }
    },
    projectId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'project_id',
      references: {
        model: 'projects',
        key: 'id'
      }
    }
  }, {
    tableName: 'events',
    timestamps: true,
    underscored: true
  });

  return Event;
};
