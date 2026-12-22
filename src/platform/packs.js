import { PLATFORM_CAPABILITIES } from '../config.js';
import { AppError } from '../core/crypto.js';
import { requireWorkspaceRole } from '../core/auth.js';

export function listIntegrationPacks(db) {
  const states = new Map(
    db.prepare('SELECT * FROM integration_pack_states').all().map((r) => [r.platform, r]),
  );
  return Object.values(PLATFORM_CAPABILITIES).map((cap) => {
    const st = states.get(cap.platform) || { enabled: 0, adapter_mode: 'contract_mock', compliance_verified: 0, verified_at: null, notes: cap.compliance_notes };
    return {
      ...cap,
      enabled: Boolean(st.enabled),
      adapter_mode: st.adapter_mode,
      compliance_verified: Boolean(st.compliance_verified),
      verified_at: st.verified_at,
      notes: st.notes,
      live_evidence: st.adapter_mode === 'live' && Boolean(st.compliance_verified),
    };
  });
}

export function updateIntegrationPackState(db, userId, workspaceId, platform, patch) {
  requireWorkspaceRole(db, userId, workspaceId, 'owner');
  if (!PLATFORM_CAPABILITIES[platform]) {
    throw new AppError(400, 'invalid_platform', `Platform tidak dikenal: ${platform}`);
  }
  const current = db.prepare('SELECT * FROM integration_pack_states WHERE platform = ?').get(platform);
  const nextCompliance = patch.compliance_verified !== undefined ? (patch.compliance_verified ? 1 : 0) : current.compliance_verified;
  const nextMode = patch.adapter_mode || current.adapter_mode;
  if (!['disabled', 'contract_mock', 'live'].includes(nextMode)) {
    throw new AppError(400, 'invalid_adapter_mode', 'Mode adapter tidak valid.');
  }
  // Compliance gate: live mode cannot be enabled before compliance_verified=true
  if (nextMode === 'live' && !nextCompliance) {
    throw new AppError(400, 'compliance_not_verified', 'Adapter live tidak dapat diaktifkan sebelum checklist kepatuhan diverifikasi.');
  }
  const nextEnabled = patch.enabled !== undefined ? (patch.enabled ? 1 : 0) : current.enabled;
  const verifiedAt = nextCompliance ? (current.verified_at || new Date().toISOString()) : null;
  db.prepare(`
    UPDATE integration_pack_states
    SET enabled = ?, adapter_mode = ?, compliance_verified = ?, verified_at = ?, notes = ?
    WHERE platform = ?
  `).run(nextEnabled, nextMode, nextCompliance, verifiedAt, patch.notes ?? current.notes, platform);
  return listIntegrationPacks(db).find((p) => p.platform === platform);
}

// Contract mock adapter mapping responses to canonical records (explicitly labeled non-live).
export function mapMockAdapterPayload(platform, externalAccountId) {
  const cap = PLATFORM_CAPABILITIES[platform];
  if (!cap) throw new AppError(400, 'invalid_platform', `Platform tidak didukung: ${platform}`);
  const now = new Date().toISOString();
  return {
    adapter_mode: 'contract_mock',
    is_live: false,
    platform,
    external_account_id: externalAccountId,
    profile_metrics: [
      {
        metric_key: 'followers_total',
        metric_value: 15250,
        value_status: 'value',
        source_type: 'public_data',
        source_provider: `${platform}_contract_mock`,
        access_scope: 'owner_authorized',
        platform_metric_name: 'followers_count',
        collected_at: now,
        quality_status: 'estimated',
        is_estimated: true,
        notes: 'Hasil adapter mock kontrak (bukan respons API live).',
      },
    ],
  };
}
