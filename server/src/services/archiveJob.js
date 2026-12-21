const cron = require('node-cron');
const Item = require('../models/Item');

function scheduleArchiveJob() {
  return cron.schedule('0 0 * * *', async () => {
    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    try {
      const result = await Item.updateMany(
        { status: 'OPEN', createdAt: { $lt: cutoff } },
        { $set: { status: 'ARCHIVED' } }
      );
      console.log(`Archived ${result.modifiedCount} stale open item(s)`);
    } catch (error) {
      console.error('Unable to archive stale items:', error);
    }
  });
}

module.exports = scheduleArchiveJob;
