export const PRESENCE_INTERVAL_MS = 10_000;
export const PRESENCE_TTL_MS = 30_000;

// Every tab has its own lease. A participant is online while any tab is alive.
// Keep the timestamp server-owned; never trust a visitor's device clock.
export const ACTIVE_PARTICIPANT_SQL = `EXISTS (
  SELECT 1 FROM presence s WHERE s.participant_id = p.id AND s.connected = 1
  AND s.last_seen > CAST((julianday('now') - 2440587.5) * 86400000 AS INTEGER) - ${PRESENCE_TTL_MS}
)`;
