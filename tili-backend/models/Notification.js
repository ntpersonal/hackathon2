module.exports = (sequelize, DataTypes) => {
  const Notification = sequelize.define('Notification', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      },
      comment: 'User who receives the notification'
    },
    type: {
      type: DataTypes.ENUM(
        'task_assigned',
        'task_updated',
        'task_completed',
        'team_invitation',
        'invitation_accepted',
        'invitation_declined',
        'project_added',
        'meeting_scheduled',
        'document_uploaded',
        'comment_added'
      ),
      allowNull: false,
      comment: 'Type of notification'
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: false,
      comment: 'Notification title'
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false,
      comment: 'Notification message'
    },
    isRead: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Whether notification has been read'
    },
    relatedEntityType: {
      type: DataTypes.ENUM('task', 'project', 'team', 'meeting', 'document', 'invitation'),
      allowNull: true,
      comment: 'Type of related entity'
    },
    relatedEntityId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'ID of related entity'
    },
    actionUrl: {
      type: DataTypes.STRING(500),
      allowNull: true,
      comment: 'URL to navigate when notification is clicked'
    },
    triggeredBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id'
      },
      comment: 'User who triggered the notification'
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Additional metadata'
    }
  }, {
    tableName: 'notifications',
    timestamps: true,
    indexes: [
      {
        fields: ['userId']
      },
      {
        fields: ['isRead']
      },
      {
        fields: ['type']
      },
      {
        fields: ['createdAt']
      }
    ]
  });

  // Instance methods
  Notification.prototype.markAsRead = async function() {
    this.isRead = true;
    return await this.save();
  };

  // Static methods
  Notification.getUnreadCount = async function(userId) {
    return await Notification.count({
      where: {
        userId,
        isRead: false
      }
    });
  };

  Notification.markAllAsRead = async function(userId) {
    return await Notification.update(
      { isRead: true },
      {
        where: {
          userId,
          isRead: false
        }
      }
    );
  };

  return Notification;
};
