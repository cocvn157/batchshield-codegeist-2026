import api, { route } from '@forge/api';
import { BATCHSHIELD_FIXTURES, findLotByKeyOrId } from '../data/fixtures';
import type { AdfDocument, LotRecord } from '../types';

export interface LiveAtlassianHydration {
  mode: 'forge-live' | 'standalone-demo';
  lots: LotRecord[];
  activeLot: LotRecord;
}

function cloneLots(): LotRecord[] {
  return BATCHSHIELD_FIXTURES.map((lot) => ({
    ...lot,
    standards: [...lot.standards],
    deviationOwner: { ...lot.deviationOwner },
    qaApprover: lot.qaApprover ? { ...lot.qaApprover } : null,
    candidateApprovers: lot.candidateApprovers.map((c) => ({ ...c })),
    capas: lot.capas.map((c) => ({ ...c })),
    sops: lot.sops.map((s) => ({ ...s })),
    supplierLots: lot.supplierLots.map((s) => ({ ...s })),
    cleanroom: { ...lot.cleanroom },
    lineageNodes: lot.lineageNodes.map((n) => ({ ...n })),
    lineageEdges: lot.lineageEdges.map((e) => ({ ...e })),
    initialLedgerSeed: lot.initialLedgerSeed.map((l) => ({ ...l }))
  }));
}

/**
 * Hydrates Jira issue, Confluence SOP, and Teamwork Graph metadata when running inside Forge,
 * with deterministic fallback to the 4 domain fixtures when outside Jira or unlinked.
 */
export async function resolveLotWorkspaceContext(
  lotOrIssueKey?: string | null
): Promise<LiveAtlassianHydration> {
  const lots = cloneLots();
  const activeLot = findLotByKeyOrId(lots, lotOrIssueKey);

  if (!lotOrIssueKey) {
    return { mode: 'standalone-demo', lots, activeLot };
  }

  let liveMode = false;
  try {
    const issueRes = await api
      .asApp()
      .requestJira(route`/rest/api/3/issue/${activeLot.issueKey}?fields=summary,status,assignee,reporter`);
    if (issueRes.ok) {
      liveMode = true;
      const issueJson = (await issueRes.json()) as {
        fields?: {
          summary?: string;
          reporter?: { accountId?: string; displayName?: string };
        };
      };
      if (issueJson.fields?.reporter?.accountId && issueJson.fields.reporter.displayName) {
        activeLot.deviationOwner = {
          ...activeLot.deviationOwner,
          accountId: issueJson.fields.reporter.accountId,
          displayName: issueJson.fields.reporter.displayName
        };
      }
    }
  } catch {
    // Expected outside live Forge environment
  }

  const firstSop = activeLot.sops[0];
  if (liveMode && firstSop) {
    try {
      const confRes = await api
        .asApp()
        .requestConfluence(route`/wiki/rest/api/content/${firstSop.confluencePageId}`);
      if (confRes.ok) {
        const pageJson = (await confRes.json()) as { title?: string; version?: { number?: number } };
        if (pageJson.title) {
          firstSop.title = pageJson.title;
        }
      }
    } catch {
      // Confluence page may not exist in dev site; keep deterministic SOP fixture
    }
  }

  return {
    mode: liveMode ? 'forge-live' : 'standalone-demo',
    lots,
    activeLot
  };
}

export async function postJiraAdfComment(
  issueKey: string,
  adfDocument: AdfDocument
): Promise<{ posted: boolean; reason?: string }> {
  try {
    const res = await api.asApp().requestJira(route`/rest/api/3/issue/${issueKey}/comment`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ body: adfDocument })
    });
    if (res.ok) {
      return { posted: true };
    }
    return { posted: false, reason: `Jira comment API returned HTTP ${res.status}` };
  } catch (err) {
    return {
      posted: false,
      reason: err instanceof Error ? err.message : 'Standalone mode — comment queued locally'
    };
  }
}
