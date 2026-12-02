import { kvs } from '@forge/kvs';
import { BATCHSHIELD_FIXTURES, buildInitialLedgers } from '../data/fixtures';
import type { AuditLedgerEntry } from '../types';

const LEDGER_KEY_PREFIX = 'batchshield:ledger:v1:';
const memoryFallback = new Map<string, AuditLedgerEntry[]>();

function getSeedForLot(lotId: string): AuditLedgerEntry[] {
  const seeds = buildInitialLedgers(BATCHSHIELD_FIXTURES);
  return seeds[lotId] ?? [];
}

export async function loadLotLedger(lotId: string): Promise<AuditLedgerEntry[]> {
  const key = `${LEDGER_KEY_PREFIX}${lotId}`;
  try {
    const stored = await kvs.get<AuditLedgerEntry[]>(key);
    if (Array.isArray(stored) && stored.length > 0) {
      return stored;
    }
  } catch {
    // Graceful fallback outside Forge invocation context (tests / standalone demo)
  }

  if (memoryFallback.has(key)) {
    return memoryFallback.get(key)!;
  }

  const seeded = getSeedForLot(lotId);
  memoryFallback.set(key, seeded);
  return seeded;
}

export async function saveLotLedger(
  lotId: string,
  entries: AuditLedgerEntry[]
): Promise<AuditLedgerEntry[]> {
  const key = `${LEDGER_KEY_PREFIX}${lotId}`;
  memoryFallback.set(key, entries);
  try {
    await kvs.set(key, entries);
  } catch {
    // Graceful fallback outside Forge invocation context
  }
  return entries;
}

export async function loadAllLotLedgers(): Promise<Record<string, AuditLedgerEntry[]>> {
  const ledgers: Record<string, AuditLedgerEntry[]> = {};
  for (const lot of BATCHSHIELD_FIXTURES) {
    ledgers[lot.lotId] = await loadLotLedger(lot.lotId);
  }
  return ledgers;
}
