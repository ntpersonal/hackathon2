const { Notification } = require('../models');

/**
 * Create a notification
 */
const createNotification = async ({
  userId,
  type,
  title,
  message,
  relatedEntityType = null,
  relatedEntityId = null,
  actionUrl = null,
  triggeredBy = null,
  metadata = null
}) => {
  try {
    const notification = await Notification.create({
      userId,
      type,
      title,
      message,
      relatedEntityType,
      relatedEntityId,
      actionUrl,
      triggeredBy,
      metadata,
      isRead: false
    });

    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
    return null;
  }
};

/**
 * Notify user about task assignment
 */
const notifyTaskAssigned = async (task, assignedToUserId, assignedByUserId) => {
  return await createNotification({
    userId: assignedToUserId,
    type: 'task_assigned',
    title: 'New Task Assigned',
    message: `You have been assigned to task: ${task.taskName || task.title}`,
    relatedEntityType: 'task',
    relatedEntityId: task.id,
    actionUrl: `/membre/tasks`,
    triggeredBy: assignedByUserId,
    metadata: {
      taskId: task.id,
      taskName: task.taskName || task.title,
      projectId: task.projectId
    }
  });
};

/**
 * Notify user about task update
 */
const notifyTaskUpdated = async (task, userId, updatedByUserId) => {
  if (userId === updatedByUserId) return null; // Don't notify if user updated their own task
  
  return await createNotification({
    userId,
    type: 'task_updated',
    title: 'Task Updated',
    message: `Task "${task.taskName || task.title}" has been updated`,
    relatedEntityType: 'task',
    relatedEntityId: task.id,
    actionUrl: `/membre/scrumboard`,
    triggeredBy: updatedByUserId,
    metadata: {
      taskId: task.id,
      taskName: task.taskName || task.title
    }
  });
};

/**
 * Notify team invitation
 */
const notifyTeamInvitation = async (invitation, invitedUserId, invitedByUserId, teamName) => {
  return await createNotification({
    userId: invitedUserId,
    type: 'team_invitation',
    title: 'Team Invitation',
    message: `You have been invited to join team: ${teamName}`,
    relatedEntityType: 'invitation',
    relatedEntityId: invitation.id,
    actionUrl: `/membre/invitations`,
    triggeredBy: invitedByUserId,
    metadata: {
      invitationId: invitation.id,
      teamId: invitation.teamId,
      teamName
    }
  });
};

/**
 * Notify invitation response (accepted/declined)
 */
const notifyInvitationResponse = async (invitation, managerId, userName, accepted) => {
  return await createNotification({
    userId: managerId,
    type: accepted ? 'invitation_accepted' : 'invitation_declined',
    title: accepted ? 'Invitation Accepted' : 'Invitation Declined',
    message: `${userName} has ${accepted ? 'accepted' : 'declined'} your team invitation`,
    relatedEntityType: 'team',
    relatedEntityId: invitation.teamId,
    actionUrl: `/chefprojet/team`,
    triggeredBy: invitation.userId,
    metadata: {
      invitationId: invitation.id,
      teamId: invitation.teamId,
      userId: invitation.userId,
      userName
    }
  });
};

/**
 * Notify project members about new task
 */
const notifyProjectNewTask = async (task, projectMembers, createdByUserId) => {
  const notifications = [];
  
  for (const member of projectMembers) {
    if (member.userId === createdByUserId) continue; // Don't notify creator
    
    const notification = await createNotification({
      userId: member.userId,
      type: 'task_updated',
      title: 'New Task in Project',
      message: `A new task "${task.taskName || task.title}" was added to your project`,
      relatedEntityType: 'task',
      relatedEntityId: task.id,
      actionUrl: `/membre/scrumboard`,
      triggeredBy: createdByUserId,
      metadata: {
        taskId: task.id,
        taskName: task.taskName || task.title,
        projectId: task.projectId
      }
    });
    
    if (notification) notifications.push(notification);
  }
  
  return notifications;
};

/**
 * Notify about meeting
 */
const notifyMeetingScheduled = async (meeting, participantIds, scheduledByUserId) => {
  const notifications = [];
  
  for (const userId of participantIds) {
    if (userId === scheduledByUserId) continue;
    
    const notification = await createNotification({
      userId,
      type: 'meeting_scheduled',
      title: 'Meeting Scheduled',
      message: `New meeting: ${meeting.title}`,
      relatedEntityType: 'meeting',
      relatedEntityId: meeting.id,
      actionUrl: `/membre/meetings`,
      triggeredBy: scheduledByUserId,
      metadata: {
        meetingId: meeting.id,
        meetingTitle: meeting.title,
        startTime: meeting.startTime
      }
    });
    
    if (notification) notifications.push(notification);
  }
  
  return notifications;
};

/**
 * Notify team managers about document upload
 */
const notifyDocumentUploaded = async (document, uploadedByUser, teamManagers) => {
  const notifications = [];
  
  for (const manager of teamManagers) {
    if (manager.id === uploadedByUser.id) continue; // Don't notify uploader
    
    const notification = await createNotification({
      userId: manager.id,
      type: 'document_uploaded',
      title: 'New Document Uploaded',
      message: `${uploadedByUser.firstName} ${uploadedByUser.lastName} uploaded a document: ${document.title}`,
      relatedEntityType: 'document',
      relatedEntityId: document.id,
      actionUrl: `/chefprojet/documents`,
      triggeredBy: uploadedByUser.id,
      metadata: {
        documentId: document.id,
        documentTitle: document.title,
        uploadedBy: `${uploadedByUser.firstName} ${uploadedByUser.lastName}`
      }
    });
    
    if (notification) notifications.push(notification);
  }
  
  return notifications;
};

module.exports = {
  createNotification,
  notifyTaskAssigned,
  notifyTaskUpdated,
  notifyTeamInvitation,
  notifyInvitationResponse,
  notifyProjectNewTask,
  notifyMeetingScheduled,
  notifyDocumentUploaded
};
