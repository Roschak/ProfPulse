import { newId } from './crypto.js';
import { withTransaction } from '../db/database.js';
import { requireWorkspaceRole, writeAuditEvent } from './auth.js';
import { upsertPost, writePostMetricSnapshots, writeProfileMetricSnapshots } from './metrics.js';

// Deterministic isolated demo dataset (F-05). Never mixed with dataset='real'.
export function loadDemoDataset(db, userId, workspaceId) {
  requireWorkspaceRole(db, userId, workspaceId, 'analyst');
  const existing = db.prepare("SELECT COUNT(*) AS cnt FROM social_profiles WHERE workspace_id = ? AND dataset = 'demo'").get(workspaceId);
  if (existing.cnt > 0) {
    return { already_loaded: true, profiles_count: existing.cnt, dataset: 'demo' };
  }

  return withTransaction(db, () => {
    const now = new Date();
    const daysAgo = (d) => new Date(now.getTime() - d * 86400000).toISOString();

    const profilesDef = [
      {
        platform: 'instagram',
        handle: 'demo_nina_lifestyle',
        display_name: '[DEMO] Nina Pratama',
        profile_type: 'creator',
        niche: 'lifestyle',
        country: 'ID',
        tier: 'macro',
        snapshots: [
          { days: 42, followers: 112000, posts: 210 },
          { days: 28, followers: 116500, posts: 214 },
          { days: 14, followers: 120800, posts: 218 },
          { days: 1, followers: 125400, posts: 222 },
        ],
        posts: [
          { id: 'DEMO-IG-1', days: 35, type: 'reel_short', caption: '[DEMO] Rutinitas pagi produktif', likes: 5400, comments: 320, shares: 210, saves: 890, views: 88000, reach: 64000 },
          { id: 'DEMO-IG-2', days: 29, type: 'carousel', caption: '[DEMO] 5 tips foto minimalis', likes: 3100, comments: 145, shares: 95, saves: 1120, views: null, reach: 41000 },
          { id: 'DEMO-IG-3', days: 22, type: 'image', caption: '[DEMO] Rekomendasi kopi lokal', likes: 1900, comments: 88, shares: 25, saves: 210, views: null, reach: 29000 },
          { id: 'DEMO-IG-4', days: 15, type: 'reel_short', caption: '[DEMO] Vlog akhir pekan Bandung', likes: 14200, comments: 980, shares: 640, saves: 2100, views: 215000, reach: 152000 },
          { id: 'DEMO-IG-5', days: 9, type: 'carousel', caption: '[DEMO] Review skincare 30 hari', likes: 4300, comments: 260, shares: 110, saves: 780, views: null, reach: 52000 },
          { id: 'DEMO-IG-6', days: 3, type: 'video', caption: '[DEMO] Q&A bersama followers', likes: 2800, comments: 410, shares: 70, saves: 320, views: 44000, reach: 33000 },
        ],
      },
      {
        platform: 'youtube',
        handle: 'demo_tech_nusantara',
        display_name: '[DEMO] Tech Nusantara',
        profile_type: 'channel',
        niche: 'technology',
        country: 'ID',
        tier: 'mid',
        snapshots: [
          { days: 42, followers: 68000, posts: 140 },
          { days: 28, followers: 70200, posts: 142 },
          { days: 14, followers: 72900, posts: 144 },
          { days: 1, followers: 75600, posts: 146 },
        ],
        posts: [
          { id: 'DEMO-YT-1', days: 34, type: 'video', caption: '[DEMO] Review laptop 2026', likes: 2900, comments: 340, shares: null, saves: null, views: 62000, reach: null },
          { id: 'DEMO-YT-2', days: 25, type: 'reel_short', caption: '[DEMO] Tips baterai awet', likes: 4100, comments: 180, shares: null, saves: null, views: 95000, reach: null },
          { id: 'DEMO-YT-3', days: 16, type: 'video', caption: '[DEMO] Perbandingan kamera flagship', likes: 3500, comments: 420, shares: null, saves: null, views: 78000, reach: null },
          { id: 'DEMO-YT-4', days: 7, type: 'video', caption: '[DEMO] Setup meja kerja minimalis', likes: 2200, comments: 195, shares: null, saves: null, views: 49000, reach: null },
        ],
      },
      {
        platform: 'tiktok',
        handle: 'demo_masak_cepat',
        display_name: '[DEMO] Masak Cepat ID',
        profile_type: 'creator',
        niche: 'food',
        country: 'ID',
        tier: 'micro',
        snapshots: [
          { days: 35, followers: 42000, posts: 95 },
          { days: 18, followers: 45800, posts: 99 },
          { days: 1, followers: 49500, posts: 103 },
        ],
        posts: [
          { id: 'DEMO-TT-1', days: 30, type: 'reel_short', caption: '[DEMO] Resep nasi goreng 5 menit', likes: 6200, comments: 310, shares: 420, saves: null, views: 112000, reach: null },
          { id: 'DEMO-TT-2', days: 20, type: 'reel_short', caption: '[DEMO] Tumis ayam saus tiram', likes: 3400, comments: 140, shares: 190, saves: null, views: 59000, reach: null },
          { id: 'DEMO-TT-3', days: 10, type: 'reel_short', caption: '[DEMO] Ide bekal kantor murah', likes: 5100, comments: 260, shares: 310, saves: null, views: 88000, reach: null },
          { id: 'DEMO-TT-4', days: 2, type: 'reel_short', caption: '[DEMO] Es kopi susu rumahan', likes: 0, comments: 0, shares: 0, saves: null, views: 120, reach: null },
        ],
      },
    ];

    const createdProfiles = [];
    for (const def of profilesDef) {
      const pid = newId('prf');
      const createdAt = now.toISOString();
      db.prepare(`
        INSERT INTO social_profiles
          (id, workspace_id, platform, handle, display_name, profile_type, niche, country, tier,
           tags_json, notes, source_type, dataset, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'demo', 'demo', 'active', ?, ?)
      `).run(
        pid, workspaceId, def.platform, def.handle, def.display_name, def.profile_type,
        def.niche, def.country, def.tier, JSON.stringify(['demo', def.niche]),
        'Dataset demo sintetis — bukan data akun nyata.', createdAt, createdAt,
      );
      createdProfiles.push(pid);

      const snapRecords = [];
      for (const s of def.snapshots) {
        snapRecords.push({
          metric_key: 'followers_total',
          metric_value: s.followers,
          value_status: 'value',
          source_type: 'demo',
          source_provider: 'profpulse_demo',
          access_scope: 'public',
          collected_at: daysAgo(s.days),
          idempotency_key: `demo:${workspaceId}:${def.handle}:followers:${s.days}`,
          dataset: 'demo',
        });
        snapRecords.push({
          metric_key: 'posts_total',
          metric_value: s.posts,
          value_status: 'value',
          source_type: 'demo',
          source_provider: 'profpulse_demo',
          access_scope: 'public',
          collected_at: daysAgo(s.days),
          idempotency_key: `demo:${workspaceId}:${def.handle}:posts:${s.days}`,
          dataset: 'demo',
        });
      }
      writeProfileMetricSnapshots(db, workspaceId, pid, snapRecords);

      for (const p of def.posts) {
        const post = upsertPost(db, workspaceId, pid, {
          platform_post_id: p.id,
          published_at: daysAgo(p.days),
          content_type: p.type,
          caption: p.caption,
          source_type: 'demo',
          access_scope: p.reach !== null ? 'owner_authorized' : 'public',
          dataset: 'demo',
        });
        const metrics = [];
        for (const key of ['likes', 'comments', 'shares', 'saves', 'views', 'reach']) {
          const val = p[key];
          if (val === null || val === undefined) {
            metrics.push({
              metric_key: key,
              metric_value: null,
              value_status: key === 'saves' || key === 'shares' ? 'unsupported' : 'missing',
              unavailable_reason: key === 'saves' || key === 'shares' ? 'platform_unsupported' : 'not_reported',
              source_type: 'demo',
              source_provider: 'profpulse_demo',
              access_scope: 'public',
              collected_at: daysAgo(Math.max(1, p.days - 1)),
              idempotency_key: `demo:${workspaceId}:${p.id}:${key}`,
              dataset: 'demo',
            });
          } else {
            metrics.push({
              metric_key: key,
              metric_value: val,
              value_status: 'value',
              source_type: 'demo',
              source_provider: 'profpulse_demo',
              access_scope: key === 'reach' ? 'owner_authorized' : 'public',
              collected_at: daysAgo(Math.max(1, p.days - 1)),
              idempotency_key: `demo:${workspaceId}:${p.id}:${key}`,
              dataset: 'demo',
            });
          }
        }
        writePostMetricSnapshots(db, workspaceId, post.id, metrics);
      }

      // Add aggregate audience demo snapshot for Instagram demo profile
      if (def.platform === 'instagram') {
        db.prepare(`
          INSERT INTO audience_snapshots (id, workspace_id, profile_id, collected_at, source_type, access_scope, dataset, demographics_json, quality_signals_json, created_at)
          VALUES (?, ?, ?, ?, 'demo', 'owner_authorized', 'demo', ?, ?, ?)
        `).run(
          newId('auds'), workspaceId, pid, daysAgo(1),
          JSON.stringify({
            age_groups: { '18-24': 0.34, '25-34': 0.42, '35-44': 0.16, '45+': 0.08 },
            gender: { female: 0.64, male: 0.34, unknown: 0.02 },
            top_countries: { ID: 0.86, MY: 0.06, SG: 0.04, other: 0.04 },
          }),
          JSON.stringify({ note: 'Data demo agregat, bukan bukti keaslian audiens nyata.' }),
          createdAt,
        );
      }
    }

    writeAuditEvent(db, {
      workspaceId,
      actorId: userId,
      action: 'demo.loaded',
      targetType: 'workspace',
      targetId: workspaceId,
      metadata: { profiles_created: createdProfiles.length, dataset: 'demo' },
    });

    return { loaded: true, dataset: 'demo', profiles_count: createdProfiles.length, profile_ids: createdProfiles };
  });
}

export function clearDemoDataset(db, userId, workspaceId) {
  requireWorkspaceRole(db, userId, workspaceId, 'analyst');
  return withTransaction(db, () => {
    const info = db.prepare("DELETE FROM social_profiles WHERE workspace_id = ? AND dataset = 'demo'").run(workspaceId);
    db.prepare("DELETE FROM calculations WHERE workspace_id = ? AND dataset = 'demo'").run(workspaceId);
    db.prepare("DELETE FROM reports WHERE workspace_id = ? AND dataset = 'demo'").run(workspaceId);
    db.prepare("DELETE FROM campaigns WHERE workspace_id = ? AND dataset = 'demo'").run(workspaceId);
    db.prepare("DELETE FROM score_results WHERE workspace_id = ? AND dataset = 'demo'").run(workspaceId);
    db.prepare("DELETE FROM ai_insights WHERE workspace_id = ? AND dataset = 'demo'").run(workspaceId);
    writeAuditEvent(db, {
      workspaceId,
      actorId: userId,
      action: 'demo.cleared',
      targetType: 'workspace',
      targetId: workspaceId,
      metadata: { profiles_removed: info.changes },
    });
    return { cleared: true, profiles_removed: info.changes };
  });
}
