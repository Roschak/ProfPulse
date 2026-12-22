import { newId } from '../core/crypto.js';
import { getValuationSettings } from './db.js';

function avgOrNull(values) {
  const valid = values.filter((v) => v !== null && v !== undefined && Number.isFinite(Number(v))).map(Number);
  if (valid.length === 0) return null;
  return valid.reduce((a, b) => a + b, 0) / valid.length;
}

function interpretQualityScore(score) {
  if (score === null) return 'Insufficient Data';
  if (score >= 90) return 'Indikator kualitas sangat baik';
  if (score >= 75) return 'Indikator kualitas baik';
  if (score >= 60) return 'Perlu diperhatikan';
  if (score >= 40) return 'Indikator kualitas rendah';
  return 'Membutuhkan pemeriksaan lebih lanjut';
}

export function computeAnalysisForCreator(db, creatorId, { periodDays = 30, requestedBy = null } = {}) {
  const period = [7, 30, 90].includes(Number(periodDays)) ? Number(periodDays) : 30;
  const creator = db.prepare(`
    SELECT cp.*, p.name AS platform_name, p.display_name AS platform_display
    FROM creator_profiles cp
    JOIN platforms p ON p.id = cp.platform_id
    WHERE cp.id = ?
  `).get(creatorId);
  if (!creator) {
    const err = new Error('Kreator tidak ditemukan.');
    err.status = 404;
    throw err;
  }

  const cutoff = new Date(Date.now() - period * 86400000).toISOString();
  let contents = db.prepare(`
    SELECT * FROM creator_contents WHERE creator_id = ? AND published_at >= ? ORDER BY published_at DESC
  `).all(creatorId, cutoff);

  const limitations = [];
  if (contents.length === 0) {
    // Fall back to all stored contents clearly noting period mismatch
    contents = db.prepare('SELECT * FROM creator_contents WHERE creator_id = ? ORDER BY published_at DESC').all(creatorId);
    if (contents.length > 0) {
      limitations.push(`Tidak ada konten dalam ${period} hari terakhir; menampilkan seluruh ${contents.length} konten tersimpan.`);
    } else {
      limitations.push('Belum ada data konten untuk analisis.');
    }
  }

  const avgLikes = avgOrNull(contents.map((c) => c.likes));
  const avgComments = avgOrNull(contents.map((c) => c.comments));
  const avgShares = avgOrNull(contents.map((c) => c.shares));
  const avgViews = avgOrNull(contents.map((c) => c.views));

  const totalEngagement = contents.reduce((sum, c) => {
    const l = c.likes !== null ? Number(c.likes) : 0;
    const cm = c.comments !== null ? Number(c.comments) : 0;
    const s = c.shares !== null ? Number(c.shares) : 0;
    return sum + l + cm + s;
  }, 0);

  // PRD v2.0 §4.2 Engagement Rate formulas (stored as % value for clarity)
  let erFollowers = null;
  if (creator.followers && creator.followers > 0 && (avgLikes !== null || avgComments !== null)) {
    erFollowers = (((avgLikes || 0) + (avgComments || 0)) / creator.followers) * 100;
  } else {
    limitations.push('ER by Followers tidak dapat dihitung karena followers atau likes/comments kosong.');
  }

  let erViews = null;
  if (avgViews && avgViews > 0 && (avgLikes !== null || avgComments !== null)) {
    erViews = (((avgLikes || 0) + (avgComments || 0)) / avgViews) * 100;
  } else if (contents.length > 0) {
    limitations.push('ER by Views tidak tersedia karena data views tidak lengkap.');
  }

  // Growth snapshots (no fabricated history)
  const snapshots = db.prepare('SELECT * FROM creator_snapshots WHERE creator_id = ? ORDER BY recorded_at ASC').all(creatorId);
  let growthPct = null;
  if (snapshots.length >= 2 && snapshots[0].followers > 0) {
    const first = snapshots[0].followers;
    const last = snapshots[snapshots.length - 1].followers;
    growthPct = ((last - first) / first) * 100;
  } else {
    limitations.push('Snapshot historis belum mencukupi untuk analisis tren pertumbuhan.');
  }

  // Account Quality Score (0–100) — indicative only, never claims guaranteed fake follower detection
  const factors = [];
  let qualityScore = null;
  let confidence = 'insufficient_data';

  if (contents.length >= 3 && erFollowers !== null) {
    const erScore = Math.min(100, (erFollowers / 4.5) * 100);
    factors.push({ name: 'Engagement vs Followers', score: Number(erScore.toFixed(1)), weight: 35, detail: `ER ${erFollowers.toFixed(2)}%` });

    const likesArr = contents.map((c) => c.likes).filter((v) => v !== null && v >= 0);
    const meanL = avgOrNull(likesArr) || 1;
    const variance = likesArr.reduce((acc, v) => acc + Math.pow(v - meanL, 2), 0) / Math.max(1, likesArr.length);
    const cv = Math.sqrt(variance) / meanL;
    const consistencyScore = Math.max(20, Math.min(100, 100 - cv * 45));
    factors.push({ name: 'Konsistensi Performa', score: Number(consistencyScore.toFixed(1)), weight: 25, detail: `Variasi ${(cv * 100).toFixed(0)}%` });

    const growthScore = growthPct === null ? 65 : Math.max(25, Math.min(100, 65 + growthPct * 2));
    factors.push({ name: 'Pola Pertumbuhan Followers', score: Number(growthScore.toFixed(1)), weight: 20, detail: growthPct === null ? 'Snapshot terbatas' : `${growthPct >= 0 ? '+' : ''}${growthPct.toFixed(1)}%` });

    const completeFields = contents.filter((c) => c.likes !== null && c.comments !== null && c.views !== null).length;
    const completenessScore = (completeFields / contents.length) * 100;
    factors.push({ name: 'Kelengkapan Data', score: Number(completenessScore.toFixed(1)), weight: 20, detail: `${completeFields}/${contents.length} konten lengkap` });

    qualityScore = Number(factors.reduce((s, f) => s + (f.score * f.weight) / 100, 0).toFixed(1));
    if (contents.length >= 5 && completenessScore >= 70 && creator.data_status !== 'stale') confidence = 'high';
    else if (contents.length >= 3 && completenessScore >= 40) confidence = 'medium';
    else confidence = 'low';
  }

  limitations.push('Account Quality Score bukan bukti pasti adanya fake followers atau bot.');
  if (creator.data_status === 'estimated') {
    limitations.push(`Data berasal dari sumber estimasi/demo (${creator.source_name}). Hubungkan API resmi atau Apify untuk data live.`);
  }

  const analysisId = newId('anl');
  const now = new Date().toISOString();
  const interp = interpretQualityScore(qualityScore);

  db.prepare(`
    INSERT INTO creator_analyses
      (id, creator_id, requested_by, analysis_period, posts_analyzed, quality_score, quality_interpretation,
       quality_factors_json, confidence_level, average_likes, average_comments, average_shares, average_views,
       total_engagement, engagement_rate_followers, engagement_rate_views, data_status, source_name,
       formula_version, limitations_json, analyzed_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'v2.0', ?, ?)
  `).run(
    analysisId, creatorId, requestedBy, period, contents.length, qualityScore, interp,
    JSON.stringify(factors), confidence,
    avgLikes !== null ? Number(avgLikes.toFixed(2)) : null,
    avgComments !== null ? Number(avgComments.toFixed(2)) : null,
    avgShares !== null ? Number(avgShares.toFixed(2)) : null,
    avgViews !== null ? Number(avgViews.toFixed(2)) : null,
    totalEngagement,
    erFollowers !== null ? Number(erFollowers.toFixed(4)) : null,
    erViews !== null ? Number(erViews.toFixed(4)) : null,
    creator.data_status, creator.source_name, JSON.stringify(limitations), now,
  );

  // Valuation Engine (PRD v2.0 §4.3)
  const settings = getValuationSettings(db);
  const valuations = computeValuations(db, analysisId, creator, { avgViews, erFollowers, confidence }, settings);

  return {
    analysis: getAnalysisDetail(db, analysisId),
    valuations,
  };
}

function computeValuations(db, analysisId, creator, { avgViews, erFollowers, confidence }, settings) {
  const platform = creator.platform_name;
  const niche = creator.category || 'other';
  const baseCpm = settings.base_cpm_idr[platform] || 40000;
  const nicheMult = settings.niche_multipliers[niche] || 1.0;
  const erBoost = erFollowers ? Math.min(2.0, Math.max(0.75, erFollowers / 2.5)) : 1.0;
  const reachBasis = avgViews && avgViews > 0 ? avgViews : ((creator.followers || 0) * 0.18);

  const formatsByPlatform = {
    instagram: ['instagram_feed_post', 'instagram_reels'],
    tiktok: ['tiktok_video'],
    youtube: ['youtube_shorts', 'youtube_dedicated_video'],
  };
  const formatLabels = {
    instagram_feed_post: 'Instagram Feed Post',
    instagram_reels: 'Instagram Reels',
    tiktok_video: 'TikTok Video',
    youtube_shorts: 'YouTube Shorts',
    youtube_dedicated_video: 'YouTube Dedicated Video',
  };

  const saved = [];
  const insVal = db.prepare(`
    INSERT INTO creator_valuations
      (id, analysis_id, content_format, minimum_rate, average_rate, maximum_rate,
       currency, methodology_version, assumptions_json, confidence_level, financial_label)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Estimated Value')
  `);

  for (const fk of formatsByPlatform[platform] || ['instagram_feed_post']) {
    const fmtMult = settings.format_multipliers[fk] || 1.0;
    const rawAvg = (reachBasis / 1000) * baseCpm * nicheMult * fmtMult * erBoost;
    const avgRate = Math.max(250000, Math.round(rawAvg / 50000) * 50000);
    const minRate = Math.round((avgRate * settings.rate_band_min_factor) / 50000) * 50000;
    const maxRate = Math.round((avgRate * settings.rate_band_max_factor) / 50000) * 50000;
    const assumptions = {
      reach_basis_views: Math.round(reachBasis),
      base_cpm_idr: baseCpm,
      niche,
      niche_multiplier: nicheMult,
      format_multiplier: fmtMult,
      er_boost: Number(erBoost.toFixed(2)),
    };
    const id = newId('val');
    insVal.run(id, analysisId, formatLabels[fk], minRate, avgRate, maxRate, settings.currency, settings.methodology_version, JSON.stringify(assumptions), confidence);
    saved.push({
      id,
      content_format: formatLabels[fk],
      minimum_rate: minRate,
      average_rate: avgRate,
      maximum_rate: maxRate,
      currency: settings.currency,
      methodology_version: settings.methodology_version,
      assumptions,
      confidence_level: confidence,
      financial_label: 'Estimated Value',
    });
  }
  return saved;
}

export function getYoutubeAdRevenueEstimate(db, creator, avgViews) {
  if (creator.platform_name !== 'youtube' && creator.platform !== 'youtube') return null;
  if (!avgViews || avgViews <= 0) {
    return {
      available: false,
      financial_label: 'Estimated Value',
      reason: 'Data views YouTube tidak mencukupi untuk estimasi pendapatan iklan.',
    };
  }
  const settings = getValuationSettings(db);
  const rpm = settings.youtube_rpm_idr_by_niche[creator.category] || settings.youtube_rpm_idr_by_niche.other;
  const estMonthlyViews = Math.round(avgViews * 6); // conservative assumption: ~6 uploads/month
  const estMonthlyRevenue = Math.round((estMonthlyViews / 1000) * rpm);
  const estYearlyRevenue = estMonthlyRevenue * 12;
  return {
    available: true,
    financial_label: 'Estimated Value',
    currency: settings.currency,
    estimated_rpm: rpm,
    estimated_monthly_views: estMonthlyViews,
    estimated_monthly_revenue: estMonthlyRevenue,
    estimated_yearly_revenue: estYearlyRevenue,
    disclaimer: 'Estimasi menggunakan asumsi 6 video/bulan dan RPM niche internal. Bukan pendapatan AdSense aktual.',
  };
}

export function getAnalysisDetail(db, analysisId) {
  const row = db.prepare(`
    SELECT ca.*, cp.username, cp.display_name, cp.followers, cp.category, cp.profile_url, p.name AS platform, p.display_name AS platform_display
    FROM creator_analyses ca
    JOIN creator_profiles cp ON cp.id = ca.creator_id
    JOIN platforms p ON p.id = cp.platform_id
    WHERE ca.id = ?
  `).get(analysisId);
  if (!row) return null;

  const valuations = db.prepare('SELECT * FROM creator_valuations WHERE analysis_id = ?').all(analysisId)
    .map((v) => ({ ...v, assumptions: JSON.parse(v.assumptions_json || '{}') }));
  const ytRevenue = getYoutubeAdRevenueEstimate(db, { platform_name: row.platform, category: row.category }, row.average_views);

  return {
    ...row,
    quality_factors: JSON.parse(row.quality_factors_json || '[]'),
    limitations: JSON.parse(row.limitations_json || '[]'),
    valuations,
    youtube_ad_revenue: ytRevenue,
  };
}

export function getCreatorGrowth(db, creatorId) {
  const snaps = db.prepare('SELECT * FROM creator_snapshots WHERE creator_id = ? ORDER BY recorded_at ASC').all(creatorId);
  const points = snaps.map((s, idx) => {
    const prev = idx > 0 ? snaps[idx - 1] : null;
    const delta = prev && prev.followers !== null && s.followers !== null ? s.followers - prev.followers : null;
    const growthPct = prev && prev.followers > 0 && delta !== null ? (delta / prev.followers) * 100 : null;
    return {
      ...s,
      delta_followers: delta,
      growth_pct: growthPct !== null ? Number(growthPct.toFixed(2)) : null,
    };
  });
  return {
    creator_id: creatorId,
    snapshot_count: points.length,
    sufficient: points.length >= 2,
    points,
    note: points.length < 2 ? 'Data historis belum mencukupi untuk membuat grafik pertumbuhan.' : 'Berdasarkan snapshot historis aktual yang tersimpan.',
  };
}

export function getCreatorAudience(db, creatorId) {
  const rows = db.prepare('SELECT * FROM audience_insights WHERE creator_id = ? ORDER BY demographic_type, percentage DESC').all(creatorId);
  if (rows.length === 0) {
    return {
      available: false,
      status_label: 'Audience data unavailable.',
      message: 'Data demografi audiens tidak tersedia dari sumber publik. Memerlukan analitik terotorisasi atau unggahan pemilik akun.',
      gender: [],
      age: [],
      country: [],
      city: [],
    };
  }
  const group = (t) => rows.filter((r) => r.demographic_type === t).map((r) => ({ label: r.demographic_value, percentage: r.percentage }));
  return {
    available: true,
    source: rows[0].source,
    retrieved_at: rows[0].retrieved_at,
    gender: group('gender'),
    age: group('age'),
    country: group('country'),
    city: group('city'),
  };
}

export function createPayoutRecord(db, creatorId, input, userId = null) {
  const campaignName = String(input.campaign_name || '').trim();
  if (!campaignName) {
    const err = new Error('Nama kampanye wajib diisi.');
    err.status = 400;
    throw err;
  }
  const eligibleViews = Number(input.eligible_views);
  const ratePer1000 = Number(input.rate_per_1000);
  if (!Number.isFinite(eligibleViews) || eligibleViews < 0) {
    const err = new Error('Eligible views harus angka >= 0.');
    err.status = 400;
    throw err;
  }
  if (!Number.isFinite(ratePer1000) || ratePer1000 < 0) {
    const err = new Error('Rate per 1.000 views harus angka >= 0.');
    err.status = 400;
    throw err;
  }
  const allowedStatuses = ['pending', 'calculated', 'approved', 'paid', 'rejected'];
  const status = allowedStatuses.includes(input.status) ? input.status : 'calculated';
  const amount = Math.round((eligibleViews / 1000) * ratePer1000);
  const id = newId('pay');
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO payout_records
      (id, creator_id, campaign_name, eligible_views, rate_per_1000, calculated_amount, currency, status, financial_label, notes, created_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'User Provided Value', ?, ?, ?)
  `).run(id, creatorId, campaignName, Math.round(eligibleViews), ratePer1000, amount, (input.currency || 'IDR').toUpperCase(), status, input.notes || null, userId, now);

  return db.prepare('SELECT * FROM payout_records WHERE id = ?').get(id);
}
