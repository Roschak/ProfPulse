import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { evaluatePostEr, checkComparability } from '../../src/analytics/er.js';
import { safeAggregate, validateMetricRecord, computeFreshness } from '../../src/core/metrics.js';
import { computeGrowthSeries } from '../../src/analytics/growth.js';
import { escapeCsvCell, parseCsv, toCsv } from '../../src/core/csv.js';
import { encryptSecret, decryptSecret, redactMetadata } from '../../src/core/crypto.js';
import { generateSimplePdf } from '../../src/analytics/pdf.js';

describe('Protocol 05 — Data, Provenance & Formula Invariants', () => {
  const baseMeta = {
    source_type: 'user_import',
    source_provider: 'unit_test',
    access_scope: 'imported',
    collected_at: '2026-12-01T00:00:00.000Z',
  };

  it('rejects negative count metrics, NaN, Infinity, and missing without reason', () => {
    assert.throws(() => validateMetricRecord({ ...baseMeta, metric_key: 'likes', metric_value: -1, value_status: 'value' }));
    assert.throws(() => validateMetricRecord({ ...baseMeta, metric_key: 'likes', metric_value: NaN, value_status: 'value' }));
    assert.throws(() => validateMetricRecord({ ...baseMeta, metric_key: 'likes', metric_value: Infinity, value_status: 'value' }));
    assert.throws(() => validateMetricRecord({ ...baseMeta, metric_key: 'likes', metric_value: null, value_status: 'missing' }));
    assert.throws(() => validateMetricRecord({ ...baseMeta, metric_key: 'likes', metric_value: 0, value_status: 'missing', unavailable_reason: 'not_reported' }));
  });

  it('preserves measured 0 as value and rejects derived metrics labeled official_api', () => {
    const rec = validateMetricRecord({ ...baseMeta, metric_key: 'likes', metric_value: 0, value_status: 'value' });
    assert.equal(rec.metric_value, 0);
    assert.equal(rec.value_status, 'value');
    assert.throws(() => validateMetricRecord({
      ...baseMeta,
      source_type: 'official_api',
      metric_key: 'engagement_rate',
      metric_value: 0.05,
      value_status: 'value',
    }));
  });

  it('safeAggregate ignores NULL, includes 0, returns N/A when all missing', () => {
    const allMissing = safeAggregate([null, undefined]);
    assert.equal(allMissing.status, 'not_available');
    assert.equal(allMissing.average, null);

    const mixed = safeAggregate([0, 10, null, 20]);
    assert.equal(mixed.status, 'partial');
    assert.equal(mixed.available_count, 3);
    assert.equal(mixed.expected_count, 4);
    assert.equal(mixed.sum, 30);
    assert.equal(mixed.average, 10);
    assert.equal(mixed.median, 10);
  });

  it('ER mandatory matrix from Protocol 05 §9', () => {
    const snap0 = { id: 's0', value_status: 'value', metric_value: 0 };
    const snapNull = { id: 'sn', value_status: 'missing', metric_value: null };
    const snap100 = { id: 's100', value_status: 'value', metric_value: 100 };

    const r1 = evaluatePostEr({ postMetrics: { likes: { value_status: 'value', metric_value: 10 } }, followerSnapshot: snap0 });
    assert.equal(r1.result_status, 'not_available');
    assert.equal(r1.unavailable_reason, 'zero_denominator');

    const r2 = evaluatePostEr({ postMetrics: { likes: { value_status: 'value', metric_value: 10 } }, followerSnapshot: snapNull });
    assert.equal(r2.result_status, 'not_available');
    assert.equal(r2.unavailable_reason, 'missing_denominator');

    const r3 = evaluatePostEr({ postMetrics: { likes: { value_status: 'missing', metric_value: null } }, followerSnapshot: snap100 });
    assert.equal(r3.result_status, 'not_available');
    assert.equal(r3.unavailable_reason, 'no_available_interactions');

    const r4 = evaluatePostEr({
      postMetrics: {
        likes: { value_status: 'value', metric_value: 0 },
        comments: { value_status: 'value', metric_value: 0 },
        shares: { value_status: 'value', metric_value: 0 },
        saves: { value_status: 'value', metric_value: 0 },
      },
      followerSnapshot: snap100,
    });
    assert.equal(r4.result_status, 'value');
    assert.equal(r4.result_value, 0);

    const r5 = evaluatePostEr({
      postMetrics: {
        likes: { value_status: 'value', metric_value: 10 },
        comments: { value_status: 'missing', metric_value: null, unavailable_reason: 'not_reported' },
      },
      followerSnapshot: snap100,
    });
    assert.equal(r5.result_status, 'partial');
    assert.equal(r5.result_value, 0.1);
    assert.equal(r5.partial, true);

    const r6 = evaluatePostEr({
      postMetrics: {
        likes: { value_status: 'value', metric_value: 0 },
        comments: { value_status: 'missing', metric_value: null },
      },
      followerSnapshot: snap100,
    });
    assert.equal(r6.result_status, 'partial');
    assert.equal(r6.result_value, 0);

    // Public reach must be rejected for er_reach
    const r7 = evaluatePostEr({
      postMetrics: {
        likes: { value_status: 'value', metric_value: 10 },
        reach: { value_status: 'value', metric_value: 100, access_scope: 'public' },
      },
      formulaKey: 'er_reach',
    });
    assert.equal(r7.result_status, 'not_available');
    assert.equal(r7.unavailable_reason, 'unauthorized_reach_scope');
  });

  it('growth tracker handles zero/missing previous and missing current honestly', () => {
    const g = computeGrowthSeries([
      { id: '1', collected_at: '2026-11-01T00:00:00Z', metric_value: 0, value_status: 'value', source_type: 'user_import' },
      { id: '2', collected_at: '2026-11-02T00:00:00Z', metric_value: 100, value_status: 'value', source_type: 'user_import' },
      { id: '3', collected_at: '2026-11-03T00:00:00Z', metric_value: null, value_status: 'missing', source_type: 'user_import' },
      { id: '4', collected_at: '2026-11-04T00:00:00Z', metric_value: 150, value_status: 'value', source_type: 'user_import' },
    ]);
    assert.equal(g.series[0].growth_reason, 'first_snapshot');
    assert.equal(g.series[1].growth_reason, 'zero_previous_value');
    assert.equal(g.series[2].growth_reason, 'missing_current_value');
    assert.equal(g.series[3].growth_reason, 'missing_previous_value');
  });

  it('comparability blocks demo vs real and formula mismatch', () => {
    const blocked1 = checkComparability(
      { dataset: 'demo', formula_key: 'er_followers_snapshot', formula_version: '1', platform: 'instagram' },
      { dataset: 'real', formula_key: 'er_followers_snapshot', formula_version: '1', platform: 'instagram' },
    );
    assert.equal(blocked1.status, 'blocked');

    const warned = checkComparability(
      { dataset: 'real', formula_key: 'er_followers_snapshot', formula_version: '1', platform: 'instagram' },
      { dataset: 'real', formula_key: 'er_followers_snapshot', formula_version: '1', platform: 'youtube' },
    );
    assert.equal(warned.status, 'warning');
  });

  it('CSV escapes formula injection (=, +, -, @)', () => {
    assert.equal(escapeCsvCell('=SUM(A1)'), "'=SUM(A1)");
    assert.equal(escapeCsvCell('+1+1'), "'+1+1");
    assert.equal(escapeCsvCell('-100'), "'-100");
    assert.equal(escapeCsvCell('@cmd'), "'@cmd");
    const csv = toCsv(['note'], [{ note: '=HYPERLINK("http://x")' }]);
    assert.ok(csv.includes("'=HYPERLINK"));
    const parsed = parseCsv('a,b\n1,"hello, world"\n');
    assert.equal(parsed.records[0].b, 'hello, world');
  });

  it('encrypts/decrypts secrets with AES-256-GCM and redacts audit metadata', () => {
    const enc = encryptSecret('super-secret-oauth-token-123');
    assert.notEqual(enc.ciphertext, 'super-secret-oauth-token-123');
    assert.equal(decryptSecret(enc), 'super-secret-oauth-token-123');
    const red = redactMetadata({ access_token: 'abc', nested: { password: 'xyz', ok: 'keep' } });
    assert.equal(red.access_token, '[REDACTED]');
    assert.equal(red.nested.password, '[REDACTED]');
    assert.equal(red.nested.ok, 'keep');
  });

  it('computes freshness accurately and generates valid searchable PDF bytes', () => {
    const now = new Date('2026-12-22T00:00:00Z');
    assert.equal(computeFreshness('2026-12-21T18:00:00Z', now).status, 'fresh');
    assert.equal(computeFreshness('2026-12-19T00:00:00Z', now).status, 'needs_attention');
    assert.equal(computeFreshness('2026-12-01T00:00:00Z', now).status, 'stale');

    const pdf = generateSimplePdf('ProfPulse Report', ['Line 1: hello world']);
    assert.ok(pdf.toString('utf8').startsWith('%PDF-1.4'));
    assert.ok(pdf.toString('utf8').includes('Line 1: hello world'));
  });
});
