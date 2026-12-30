import {
  buildPublicSnapshot,
  getSnapshotPublishStatus,
  publishPublicSnapshot,
  retryFailedOutboxEvents,
} from '../services/snapshot.service.js';

export async function fetchPublicSnapshot(req, res) {
  const snapshot = await buildPublicSnapshot();
  res.set('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
  res.status(200).json(snapshot);
}

export async function fetchSnapshotStatus(req, res) {
  const status = await getSnapshotPublishStatus();
  res.status(200).json({
    success: true,
    data: status,
  });
}

export async function triggerSnapshotPublish(req, res) {
  const status = await publishPublicSnapshot({ reason: 'manual-admin' });
  const httpStatus = status.status === 'error' ? 502 : 200;

  res.status(httpStatus).json({
    success: status.status !== 'error',
    message:
      status.status === 'error'
        ? `Snapshot publish failed: ${status.lastError}`
        : 'Public snapshot published successfully.',
    data: status,
  });
}

export async function retrySnapshotOutbox(req, res) {
  const { requeued } = await retryFailedOutboxEvents();
  const status = await getSnapshotPublishStatus();

  res.status(200).json({
    success: true,
    message:
      requeued > 0
        ? `Re-queued ${requeued} failed publishing event(s).`
        : 'No failed publishing events to retry.',
    data: status,
  });
}
