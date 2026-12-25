import Event from '../models/Event.js';
import EventRegistration from '../models/EventRegistration.js';
import EmailSettings from '../models/EmailSettings.js';
import { sendEventReminder } from './eventEmailService.js';

const CHECK_INTERVAL_MS = 5 * 60 * 1000;
const HOUR = 60 * 60 * 1000;

let running = false;

// One pass: for every published upcoming event, send each reminder offset that
// is now due to registrants who haven't had it. Each registrant is claimed with
// an atomic update before sending, so two server instances never double-send.
export const processDueReminders = async () => {
  if (running) return;
  running = true;
  try {
    const settings = await EmailSettings.getSingleton();
    if (!settings.enabled || !settings.host) return;

    const now = Date.now();
    const events = await Event.find({ status: 'published', startAt: { $gt: new Date(now) } });

    for (const event of events) {
      const start = event.startAt.getTime();
      const due = (event.reminderHours || []).filter((h) => now >= start - h * HOUR);
      // If several reminders are due at once (event created late, server was
      // down), only the closest one is actually sent; the rest are marked handled.
      const sendable = due.length ? Math.min(...due) : null;

      for (const hours of due) {
        const sendAt = start - hours * HOUR;

        const pending = await EventRegistration.find({
          event: event._id,
          status: 'registered',
          remindersSent: { $ne: hours }
        }).select('_id createdAt');

        for (const { _id, createdAt } of pending) {
          const claimed = await EventRegistration.findOneAndUpdate(
            { _id, remindersSent: { $ne: hours } },
            { $addToSet: { remindersSent: hours } },
            { new: true }
          );
          if (!claimed) continue;

          // Registered after this reminder was due: the confirmation email
          // already covered it, so mark it handled without sending.
          if (createdAt.getTime() >= sendAt || hours !== sendable) continue;

          try {
            await sendEventReminder(event, claimed, (start - Date.now()) / HOUR, settings);
            console.log(`[EventReminders] ${hours}h reminder sent to ${claimed.email} for "${event.title}"`);
          } catch (err) {
            console.error(`[EventReminders] Failed for ${claimed.email}:`, err.message);
            // Release the claim so the next pass retries
            await EventRegistration.updateOne({ _id }, { $pull: { remindersSent: hours } });
          }
        }
      }
    }
  } catch (err) {
    console.error('[EventReminders] Run failed:', err.message);
  } finally {
    running = false;
  }
};

export const startEventReminderScheduler = () => {
  if (process.env.EVENT_REMINDERS_ENABLED === 'false') {
    console.log('[EventReminders] Disabled (EVENT_REMINDERS_ENABLED=false)');
    return;
  }
  setTimeout(processDueReminders, 30 * 1000);
  setInterval(processDueReminders, CHECK_INTERVAL_MS).unref();
  console.log('[EventReminders] Scheduler started (checks every 5 minutes)');
};

export default { processDueReminders, startEventReminderScheduler };
