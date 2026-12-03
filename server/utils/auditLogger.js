const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');

exports.logAudit = async ({
  action,
  entityType,
  entityId = '',
  actorName = 'Administrator',
  actorRole = 'ADMIN',
  summary,
  changes = null,
}) => {
  try {
    await AuditLog.create({
      action,
      entityType,
      entityId: entityId ? String(entityId) : '',
      actorName,
      actorRole,
      summary,
      changes,
    });
  } catch (err) {
    console.error('AuditLog write error:', err.message);
  }
};

exports.createNotification = async ({
  title,
  message,
  type = 'system',
  severity = 'info',
  entityType = '',
  entityId = '',
}) => {
  try {
    await Notification.create({
      title,
      message,
      type,
      severity,
      entityType,
      entityId: entityId ? String(entityId) : '',
    });
  } catch (err) {
    console.error('Notification write error:', err.message);
  }
};
