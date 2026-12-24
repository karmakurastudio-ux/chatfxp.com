import { WorkflowEntrypoint, type WorkflowEvent, type WorkflowStep } from 'cloudflare:workers';
import type { AggregationWorkflowParams } from '../types';
import {
  compileDailyDigest,
  refreshFlightsSnapshot,
  refreshMarketsSnapshot,
  refreshMediaQueue,
  refreshNewsAndPolls,
  refreshWeatherSnapshot,
} from '../lib/dataAggregators';

export class DataAggregationWorkflow extends WorkflowEntrypoint<Env, AggregationWorkflowParams> {
  override async run(event: WorkflowEvent<AggregationWorkflowParams>, step: WorkflowStep) {
    const siteId = event.payload?.siteId || this.env.DEFAULT_SITE_ID || 'chatfxp.com';
    const edition = event.payload?.edition || 'refresh';
    const completedSteps: string[] = [];

    const retryConfig = {
      retries: { limit: 3, delay: '10 seconds' as const, backoff: 'exponential' as const },
      timeout: '2 minutes' as const,
    };

    await step.do('refresh-weather', retryConfig, async () => {
      const snap = await refreshWeatherSnapshot(this.env, siteId);
      return { localCount: snap.local.length, hazards: snap.hazards.length };
    });
    completedSteps.push('refresh-weather');

    await step.do('refresh-markets', retryConfig, async () => {
      const snap = await refreshMarketsSnapshot(this.env, siteId);
      return { fxCount: snap.fx.length, updatedAt: snap.lastUpdated };
    });
    completedSteps.push('refresh-markets');

    await step.do('refresh-flights', retryConfig, async () => {
      const snap = await refreshFlightsSnapshot(this.env, siteId);
      return { destinations: Object.keys(snap.destinations).length };
    });
    completedSteps.push('refresh-flights');

    await step.do('refresh-news-and-polls', retryConfig, async () => {
      const snap = await refreshNewsAndPolls(this.env, siteId);
      return { itemsCount: snap.items.length };
    });
    completedSteps.push('refresh-news-and-polls');

    await step.do('check-media-queue', retryConfig, async () => {
      const snap = await refreshMediaQueue(this.env, siteId);
      return { healthyCount: snap.primaryLane.length, quarantined: snap.quarantinedIds.length };
    });
    completedSteps.push('check-media-queue');

    if (edition === 'morning' || edition === 'evening' || edition === 'full') {
      const digestEdition: 'morning' | 'evening' = edition === 'evening' ? 'evening' : 'morning';
      await step.do(`compile-digest-${digestEdition}`, retryConfig, async () => {
        const snap = await compileDailyDigest(this.env, siteId, digestEdition);
        return { edition: snap.edition, bullets: snap.bullets.length };
      });
      completedSteps.push(`compile-digest-${digestEdition}`);
    }

    return {
      ok: true,
      siteId,
      edition,
      completedSteps,
      finishedAt: new Date().toISOString(),
    };
  }
}
