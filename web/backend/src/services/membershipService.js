import Membership from '../models/Membership.js';
import Notification from '../models/Notification.js';

const EXPIRING_SOON_DAYS = 7;

/**
 * Compute effective membership status from dates unless Frozen or Pending.
 */
export function resolveMembershipStatus(membership) {
  if (!membership) return null;
  if (membership.status === 'Frozen' || membership.status === 'Pending') {
    return membership.status;
  }
  if (!membership.endDate) return membership.status;

  const now = new Date();
  const end = new Date(membership.endDate);
  if (end <= now) return 'Expired';

  const diffDays = Math.ceil((end - now) / (1000 * 60 * 60 * 24));
  if (diffDays <= EXPIRING_SOON_DAYS) return 'Expiring Soon';
  return 'Active';
}

/**
 * Sync and persist membership statuses; generate renewal notification when newly expired.
 */
export async function syncMembershipStatuses(userId = null) {
  const filter = { status: { $in: ['Active', 'Expiring Soon', 'Expired'] } };
  if (userId) filter.userId = userId;

  const list = await Membership.find(filter);
  const updates = [];
  for (const m of list) {
    const prevStatus = m.status;
    const nextStatus = resolveMembershipStatus(m);
    if (nextStatus && nextStatus !== prevStatus) {
      m.status = nextStatus;
      updates.push(m.save());
      if (nextStatus === 'Expired') {
        updates.push(
          Notification.create({
            userId: m.userId,
            title: 'Membership Expired - Renew Now',
            message: `Your ${m.planType} membership has expired. Please renew your membership to continue gym access.`,
            type: 'renewal',
          })
        );
      }
    }
  }
  if (updates.length > 0) await Promise.all(updates);
  return list;
}
