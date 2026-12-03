// Only authoritative material/node responses decide revisit status, never local read state.
export function materialCompleted(material, nodes = []) {
  const node = nodes.find(item => item.id === material.nodeId);
  return [material.material_status, material.status, material.node?.material_status,
    material.node?.status, material.progress?.material_status, material.progress?.material?.status,
    node?.material_status, node?.material?.status, node?.progress?.material?.status]
    .some(status => status === 'COMPLETED');
}

// Optional server timing metadata. No artificial minimum when the RPC has none.
// Measure elapsed locally with a monotonic clock; server timestamps use server_now
// to avoid client clock skew. This is UI guidance, never proof sent to the server.
export function materialWaitSeconds(material) {
  const remaining = Number(material.remaining_read_seconds);
  if (Number.isFinite(remaining) && remaining >= 0) return remaining;
  const minimum = Math.max(0, Number(material.min_read_seconds) || 0);
  const server = Date.parse(material.server_now);
  const available = Date.parse(material.read_available_at);
  const started = Date.parse(material.read_started_at);
  if (Number.isFinite(server) && Number.isFinite(available)) return Math.max(0, (available - server) / 1000);
  if (Number.isFinite(server) && Number.isFinite(started)) return Math.max(0, minimum - (server - started) / 1000);
  return minimum;
}
