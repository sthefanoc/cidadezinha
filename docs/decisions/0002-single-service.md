# 0002 · One persistent service and PostgreSQL

## Decision

Follow the [technical specification](../technical-spec.md) for private groups.
Serve the compiled web client, HTTP routes and Socket.IO from one persistent Node.js instance on one HTTPS origin.
Keep authoritative snapshots, events and retry receipts in PostgreSQL. Use managed PostgreSQL on authorized infrastructure.

## Alternatives and consequences

Splitting origins complicates cookie and origin policy. Multiple replicas improve availability but require shared
socket fan-out and coordinated presence. Revisit replication when measured load or availability requires it.

A restart interrupts every connection. Persist decisions before notification and recover by authenticated projection.
Test restart during private selection, periodic revision reconciliation and database restoration. Keep compatibility
with active rules when rolling back. This decision does not select a vendor or authorize spending.
