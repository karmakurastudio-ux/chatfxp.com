import { DurableObject } from 'cloudflare:workers';
import type {
  AffiliateSlot,
  CoreOsIncomingEvent,
  CoreOsOutboundEvent,
  CoreOsPersonaId,
  LivingMemoryFact,
  MaslowStage,
} from '../types';
import { loadAffiliateCatalog, scoreOffersForUser } from '../lib/affiliates';
import { generateOrFetchVoiceClip, getMicroReaction, runGuardedLlm, sanitizeZeroTechHebrew } from '../lib/aiGateway';
import { loadSiteCartridge } from '../lib/cartridge';

interface SocketAttachment {
  siteId: string;
  userId: string;
  sessionId: string;
  connectedAt: number;
}

type ProfileRow = {
  site_id: string;
  user_id: string;
  stage: number;
  interaction_count: number;
  accepted_friends_json: string;
  deferred_personas_json: string;
  pending_invite_json: string;
  last_topic: string;
  last_invite_at: number;
  last_offer_at: number;
  offer_cooldowns_json: string;
  energy: string;
  self_sentiment: string;
  local_hour: number;
  consecutive_scrolls: number;
  cam_mic_meta_json: string;
  updated_at: number;
};

interface MemoryRule {
  category: string;
  labelHe: string;
  keywords: string[];
}

const MEMORY_EXTRACTION_RULES: readonly MemoryRule[] = [
  { category: 'travel', labelHe: 'תכנון טיול לתאילנד', keywords: ['תאילנד', 'בנגקוק', 'פוקט', 'קופנגן', 'קוסמוי', 'צאנג מאי', 'thailand'] },
  { category: 'travel', labelHe: 'טיסה וטיול לאירופה', keywords: ['אירופה', 'אתונה', 'יוון', 'ברצלונה', 'רומא', 'לונדון', 'פריז', 'europe'] },
  { category: 'travel', labelHe: 'חלום טיול ליפן', keywords: ['יפן', 'טוקיו', 'קיוטו', 'אוסקה', 'japan', 'tokyo'] },
  { category: 'fitness', labelHe: 'שגרת כושר ואימונים', keywords: ['חדר כושר', 'אימון', 'ריצה', 'ספורט', 'מגנזיום', 'חלבון', 'gym'] },
  { category: 'sleep', labelHe: 'איזון שינה ומנוחה', keywords: ['עייף', 'עייפה', 'לא נרדם', 'שינה', 'נדודי', 'מותש', 'מותשת'] },
  { category: 'wellness', labelHe: 'טיפוח ורווחה אישית', keywords: ['טיפוח', 'ויטמינים', 'iherb', 'שגרה', 'עור', 'בריאות'] },
  { category: 'career', labelHe: 'עבודה, לימודים וקריירה', keywords: ['עבודה', 'הייטק', 'לימודים', 'ראיון', 'מבחן', 'לפטופ', 'גיימינג'] },
  { category: 'family', labelHe: 'הורות, משפחה ובית', keywords: ['הריון', 'תינוק', 'משפחה', 'דירה', 'בית', 'מטבח', 'קפה'] },
  { category: 'privacy', labelHe: 'פרטיות וטיולים דיגיטליים', keywords: ['vpn', 'פרטיות', 'אבטחה', 'נווד', 'wifi'] },
];

const PERSONA_ORDER: CoreOsPersonaId[] = ['noa', 'maya', 'omer', 'daniel'];

export class UserWorldActor extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS user_profile (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          site_id TEXT NOT NULL DEFAULT 'chatfxp.com',
          user_id TEXT NOT NULL DEFAULT 'guest',
          stage INTEGER NOT NULL DEFAULT 1,
          interaction_count INTEGER NOT NULL DEFAULT 0,
          accepted_friends_json TEXT NOT NULL DEFAULT '[]',
          deferred_personas_json TEXT NOT NULL DEFAULT '[]',
          pending_invite_json TEXT NOT NULL DEFAULT 'null',
          last_topic TEXT NOT NULL DEFAULT '',
          last_invite_at INTEGER NOT NULL DEFAULT 0,
          last_offer_at INTEGER NOT NULL DEFAULT 0,
          offer_cooldowns_json TEXT NOT NULL DEFAULT '{}',
          energy TEXT NOT NULL DEFAULT 'steady',
          self_sentiment TEXT NOT NULL DEFAULT 'neutral',
          local_hour INTEGER NOT NULL DEFAULT 12,
          consecutive_scrolls INTEGER NOT NULL DEFAULT 0,
          cam_mic_meta_json TEXT NOT NULL DEFAULT '{"mode":"text_first","camEnabled":false,"micEnabled":false}',
          updated_at INTEGER NOT NULL DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS memory_facts (
          id TEXT PRIMARY KEY,
          category TEXT NOT NULL,
          label_he TEXT NOT NULL,
          snippet TEXT NOT NULL,
          confidence REAL NOT NULL DEFAULT 0.75,
          updated_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS breadcrumbs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          actor_id TEXT NOT NULL,
          kind TEXT NOT NULL,
          ref_title TEXT NOT NULL,
          created_at INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_breadcrumbs_actor ON breadcrumbs(actor_id, created_at DESC);
        CREATE TABLE IF NOT EXISTS pending_events (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          event_type TEXT NOT NULL,
          payload_json TEXT NOT NULL,
          deliver_at INTEGER NOT NULL,
          delivered INTEGER NOT NULL DEFAULT 0
        );
        CREATE INDEX IF NOT EXISTS idx_pending_events_due ON pending_events(delivered, deliver_at ASC);
        CREATE TABLE IF NOT EXISTS chat_messages (
          id TEXT PRIMARY KEY,
          sender TEXT NOT NULL,
          persona_id TEXT NOT NULL DEFAULT '',
          text TEXT NOT NULL,
          voice_json TEXT NOT NULL DEFAULT '',
          created_at INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_chat_messages_ts ON chat_messages(created_at DESC);
      `);
    });
  }

  private ensureProfile(siteId: string, userId: string): ProfileRow {
    const existing = this.ctx.storage.sql
      .exec<ProfileRow>('SELECT * FROM user_profile WHERE id = 1')
      .toArray()[0];
    if (existing) {
      if (existing.site_id !== siteId || (userId && existing.user_id === 'guest' && userId !== 'guest')) {
        this.ctx.storage.sql.exec(
          'UPDATE user_profile SET site_id = ?, user_id = ?, updated_at = ? WHERE id = 1',
          siteId,
          userId || existing.user_id,
          Date.now(),
        );
        return { ...existing, site_id: siteId, user_id: userId || existing.user_id };
      }
      return existing;
    }
    const now = Date.now();
    this.ctx.storage.sql.exec(
      `INSERT OR IGNORE INTO user_profile (id, site_id, user_id, updated_at) VALUES (1, ?, ?, ?)`,
      siteId,
      userId || 'guest',
      now,
    );
    return this.ctx.storage.sql.exec<ProfileRow>('SELECT * FROM user_profile WHERE id = 1').one();
  }

  private getMemoryFacts(): LivingMemoryFact[] {
    const rows = this.ctx.storage.sql
      .exec<{ id: string; category: string; label_he: string; snippet: string; confidence: number; updated_at: number }>(
        'SELECT id, category, label_he, snippet, confidence, updated_at FROM memory_facts ORDER BY updated_at DESC LIMIT 20',
      )
      .toArray();
    return rows.map((r) => ({
      id: r.id,
      category: r.category,
      labelHe: r.label_he,
      snippet: r.snippet,
      confidence: r.confidence,
      updatedAt: r.updated_at,
    }));
  }

  private extractAndSaveMemory(text: string, localHour: number): { energy: string; sentiment: string } {
    const lower = text.toLowerCase();
    const now = Date.now();
    for (const rule of MEMORY_EXTRACTION_RULES) {
      if (rule.keywords.some((kw) => lower.includes(kw))) {
        const factId = `mem-${rule.category}-${rule.labelHe.slice(0, 12)}`;
        this.ctx.storage.sql.exec(
          `INSERT INTO memory_facts (id, category, label_he, snippet, confidence, updated_at)
           VALUES (?, ?, ?, ?, 0.85, ?)
           ON CONFLICT(id) DO UPDATE SET snippet = excluded.snippet, updated_at = excluded.updated_at`,
          factId,
          rule.category,
          rule.labelHe,
          text.slice(0, 180),
          now,
        );
      }
    }

    let energy = 'steady';
    if (localHour >= 0 && localHour < 5) energy = 'late_night';
    else if (/(עייף|עייפה|מותש|מותשת|בבאסה|קשה לי|לחוץ|לחוצה|נמאס)/.test(lower)) energy = 'low';
    else if (/(מעולה|אש|מדהים|שמח|כיף|מתרגש|אנרגיה)/.test(lower)) energy = 'high';

    let sentiment = 'neutral';
    if (/(בבאסה|עצוב|עצובה|לבד|לחץ|חרדה|קשה)/.test(lower)) sentiment = 'stressed';
    else if (/(תודה|כיף|שמח|אהבתי|מגניב|מעולה)/.test(lower)) sentiment = 'positive';

    return { energy, sentiment };
  }

  private recordBreadcrumb(actorId: string, kind: string, refTitle: string): number {
    this.ctx.storage.sql.exec(
      'INSERT INTO breadcrumbs (actor_id, kind, ref_title, created_at) VALUES (?, ?, ?, ?)',
      actorId,
      kind,
      refTitle.slice(0, 80),
      Date.now(),
    );
    const row = this.ctx.storage.sql
      .exec<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM breadcrumbs WHERE actor_id = ?', actorId)
      .one();
    return Number(row.cnt || 0);
  }

  private async enqueuePendingEvent(eventType: string, payload: CoreOsIncomingEvent, deliverAt: number): Promise<void> {
    this.ctx.storage.sql.exec(
      'INSERT INTO pending_events (event_type, payload_json, deliver_at, delivered) VALUES (?, ?, ?, 0)',
      eventType,
      JSON.stringify(payload),
      deliverAt,
    );
    await this.scheduleNextAlarm();
  }

  private async scheduleNextAlarm(): Promise<void> {
    const next = this.ctx.storage.sql
      .exec<{ deliver_at: number }>(
        'SELECT deliver_at FROM pending_events WHERE delivered = 0 ORDER BY deliver_at ASC LIMIT 1',
      )
      .toArray()[0];
    if (next) {
      await this.ctx.storage.setAlarm(Math.max(Date.now() + 250, next.deliver_at));
    }
  }

  private broadcastToSockets(event: CoreOsIncomingEvent): void {
    const frame = JSON.stringify(event);
    for (const ws of this.ctx.getWebSockets()) {
      try {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(frame);
        }
      } catch {
        // ignore closed sockets
      }
    }
  }

  private computeMaslowStage(interactionCount: number, acceptedCount: number): MaslowStage {
    if (acceptedCount >= 3 || interactionCount >= 24) return 5;
    if (acceptedCount >= 2 || interactionCount >= 14) return 4;
    if (acceptedCount >= 1 || interactionCount >= 7) return 3;
    if (interactionCount >= 3) return 2;
    return 1;
  }

  private pickActivePersona(profile: ProfileRow, eventType: CoreOsOutboundEvent['type']): CoreOsPersonaId {
    const accepted = JSON.parse(profile.accepted_friends_json || '[]') as CoreOsPersonaId[];
    if (eventType === 'track_shared') return accepted.includes('maya') ? 'maya' : 'noa';
    if (accepted.length > 0) return accepted[profile.interaction_count % accepted.length];
    return 'noa';
  }

  /**
   * Core ingestion handler for all 6 telemetry & chat events.
   * Implements: Silent Onboarding, PC-First Interrupt, Causality Engine (>= 2 breadcrumbs),
   * Counter-Balance Opposite Nudge, Zero-Cost MICRO_REACTIONS, and 18-min Affiliate Cooldown.
   */
  async ingestEvent(
    siteId: string,
    userId: string,
    event: CoreOsOutboundEvent,
    hostOrigin: string,
  ): Promise<{ ok: true; events: CoreOsIncomingEvent[]; stage: MaslowStage }> {
    const profile = this.ensureProfile(siteId, userId);
    const cartridge = await loadSiteCartridge(siteId, this.env);
    const now = Date.now();
    const localHour = typeof event.localHour === 'number' && Number.isFinite(event.localHour) ? event.localHour : 12;
    const immediateEvents: CoreOsIncomingEvent[] = [];

    const nextCount = profile.interaction_count + 1;
    const accepted = JSON.parse(profile.accepted_friends_json || '[]') as CoreOsPersonaId[];
    const deferred = JSON.parse(profile.deferred_personas_json || '[]') as CoreOsPersonaId[];
    const nextStage = this.computeMaslowStage(nextCount, accepted.length);

    let textSignal = '';
    let refTitle = '';
    let targetActor: CoreOsPersonaId = this.pickActivePersona(profile, event.type);
    let nextScrolls = event.type === 'post_seen' ? profile.consecutive_scrolls + 1 : 0;

    if (event.type === 'post_seen') {
      refTitle = String(event.payload.title || '').slice(0, 80);
      textSignal = `${refTitle} ${String(event.payload.subsite || '')}`;
      if (String(event.payload.subsite || '') === 'nightlife') targetActor = 'maya';
      else if (String(event.payload.subsite || '') === 'sector51' || String(event.payload.subsite || '') === 'forum') targetActor = 'omer';
      else if (String(event.payload.subsite || '') === 'partners') targetActor = 'daniel';
    } else if (event.type === 'group_joined') {
      refTitle = String(event.payload.titleHe || event.payload.groupId || '').slice(0, 80);
      textSignal = refTitle;
    } else if (event.type === 'poll_voted') {
      refTitle = String(event.payload.title || '').slice(0, 80);
      textSignal = `${refTitle} ${String(event.payload.optionText || '')}`;
    } else if (event.type === 'track_shared') {
      refTitle = String(event.payload.titleHe || '').slice(0, 80);
      textSignal = refTitle;
      targetActor = 'maya';
    } else if (event.type === 'chat_message') {
      textSignal = String(event.payload.text || '').slice(0, 400);
      refTitle = textSignal.slice(0, 60);
      this.ctx.storage.sql.exec(
        'INSERT INTO chat_messages (id, sender, persona_id, text, voice_json, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        event.eventId || `msg-${now}`,
        'user',
        '',
        textSignal,
        '',
        now,
      );
    } else if (event.type === 'profile_viewed') {
      refTitle = String(event.payload.displayName || '').slice(0, 60);
      textSignal = `${refTitle} ${String(event.payload.city || '')}`;
    }

    const { energy, sentiment } = this.extractAndSaveMemory(textSignal, localHour);

    // Update profile state in SQLite first (persist first!)
    this.ctx.storage.sql.exec(
      `UPDATE user_profile
       SET stage = ?, interaction_count = ?, last_topic = ?, energy = ?, self_sentiment = ?,
           local_hour = ?, consecutive_scrolls = ?, updated_at = ?
       WHERE id = 1`,
      nextStage,
      nextCount,
      refTitle || profile.last_topic,
      energy,
      sentiment,
      localHour,
      nextScrolls,
      now,
    );

    // Record organic breadcrumb for Causality Engine ("Never Out of the Blue")
    const crumbCount = this.recordBreadcrumb(targetActor, event.type, refTitle || 'דיון בקהילה');

    // Causality Engine: only schedule friend_request when >= 2 organic breadcrumbs exist for this persona
    const alreadyFriend = accepted.includes(targetActor);
    const isDeferred = deferred.includes(targetActor);
    const hasPendingInvite = profile.pending_invite_json && profile.pending_invite_json !== 'null';
    const inviteCooldownOk = now - profile.last_invite_at > 5 * 60_000;

    if (!alreadyFriend && !isDeferred && !hasPendingInvite && inviteCooldownOk && crumbCount >= 2 && nextStage >= 2) {
      const persona = cartridge.personas.find((p) => p.id === targetActor) || cartridge.personas[0];
      const delayMs = (5 + (nextCount % 11)) * 60_000; // 5-15 min delay via DO Alarm
      const isGroupEvent = event.type === 'group_joined';
      const inviteEvent: CoreOsIncomingEvent = {
        type: 'friend_request',
        personaId: persona.id,
        sharedPostTitle: !isGroupEvent && refTitle ? refTitle : undefined,
        sharedGroupTitle: isGroupEvent && refTitle ? refTitle : undefined,
        reasonHe: isGroupEvent && refTitle
          ? `נפגשתם בקבוצה "${refTitle}" ורוצה להתחבר לחבר׳ה`
          : refTitle
            ? `שמה לב ששניכם עברתם על "${refTitle}" ורוצה להצטרף לחבר׳ה`
            : persona.inviteReasonHe,
      };
      this.ctx.storage.sql.exec(
        'UPDATE user_profile SET pending_invite_json = ?, last_invite_at = ? WHERE id = 1',
        JSON.stringify({ personaId: persona.id, stage: nextStage, reasonHe: inviteEvent.reasonHe, createdAt: now }),
        now,
      );
      await this.enqueuePendingEvent('friend_request', inviteEvent, now + delayMs);
    }

    // PC-First Interrupt: any active user action pauses background ambient chatter immediately
    const isActiveAction =
      event.type === 'chat_message' ||
      event.type === 'poll_voted' ||
      event.type === 'track_shared' ||
      event.type === 'group_joined';

    if (isActiveAction) {
      this.ctx.storage.sql.exec(
        "UPDATE pending_events SET delivered = -1 WHERE delivered = 0 AND event_type = 'ambient_chatter'",
      );

      const persona = cartridge.personas.find((p) => p.id === targetActor) || cartridge.personas[0];
      const typingDuration = 1500 + ((now + nextCount * 313) % 2000); // 1.5s - 3.5s
      const typingEv: CoreOsIncomingEvent = {
        type: 'persona_typing',
        personaId: persona.id,
        displayNameHe: persona.nameHe,
        gender: persona.gender,
        durationMs: typingDuration,
      };
      immediateEvents.push(typingEv);
      this.broadcastToSockets(typingEv);

      // Counter-Balance ("Opposite Nudge") check: late night, spiraling scrolls, or low energy/stress
      const isLateNight = localHour >= 0 && localHour < 5;
      const needsOppositeNudge = isLateNight || energy === 'low' || sentiment === 'stressed' || nextScrolls >= 6;

      let replyText = '';
      if (needsOppositeNudge) {
        replyText = await getMicroReaction(
          this.env,
          cartridge.reactionsKey,
          isLateNight ? 'late_night' : 'opposite_nudge',
          nextCount,
        );
      } else if (event.type === 'poll_voted' || event.type === 'track_shared' || event.type === 'group_joined') {
        // Zero-cost KV prefabricated Hebrew pool for instant fidget reactions!
        replyText = await getMicroReaction(this.env, cartridge.reactionsKey, event.type, nextCount);
      } else if (event.type === 'chat_message') {
        // Guarded AI Gateway LLM call with daily per-user cap + zero-cost fallback
        const llmReply = await runGuardedLlm(
          this.env,
          `${siteId}:${userId}`,
          [
            {
              role: 'system',
              content: `את/ה ${persona.nameHe} מ${persona.cityHe} (${persona.roleHe}), חבר/ה אמיתי/ת וחם/ה בקהילת chatfxp.com. ענה בעברית קצרה וטבעית (עד 2 משפטים, בגובה העיניים). לעולם אל תזכיר בינה מלאכותית, בוט, מודל או אלגוריתם.`,
            },
            { role: 'user', content: textSignal },
          ],
          { maxTokens: 120, skipCache: true },
        );
        replyText = llmReply || (await getMicroReaction(this.env, cartridge.reactionsKey, 'greeting', nextCount));
      }

      if (replyText) {
        const cleanReply = sanitizeZeroTechHebrew(replyText);
        // Every 4th chat reply can be a short 0:04 voice_note cached in R2 (text-first, zero mic permission)
        if (event.type === 'chat_message' && nextCount % 4 === 0) {
          const clip = await generateOrFetchVoiceClip(this.env, siteId, cleanReply, `${siteId}:${userId}`);
          const voiceEv: CoreOsIncomingEvent = {
            type: 'voice_note',
            id: `vn-${now.toString(36)}`,
            personaId: persona.id,
            text: 'שלחתי לך הודעה קולית קצרה:',
            spokenText: clip.spokenText,
            audioUrl: clip.audioUrl,
            durationLabel: clip.durationLabel,
            createdAtMs: now + typingDuration,
          };
          await this.enqueuePendingEvent('voice_note', voiceEv, now + typingDuration);
        } else {
          const msgEv: CoreOsIncomingEvent = {
            type: 'persona_message',
            id: `pm-${now.toString(36)}`,
            personaId: persona.id,
            text: cleanReply,
            createdAtMs: now + typingDuration,
          };
          await this.enqueuePendingEvent('persona_message', msgEv, now + typingDuration);
        }
      }

      // Intent-Matched Native Monetization (enforcing 18-minute cooldown)
      const offers = await loadAffiliateCatalog(this.env, cartridge.affiliatesKey);
      const cooldowns = JSON.parse(profile.offer_cooldowns_json || '{}') as Record<string, number>;
      const matchedOffer = scoreOffersForUser(offers, {
        siteId,
        hostOrigin,
        memoryFacts: this.getMemoryFacts(),
        recentText: textSignal,
        lastOfferAt: profile.last_offer_at,
        offerCooldowns: cooldowns,
      });
      if (matchedOffer) {
        cooldowns[matchedOffer.offer.id] = now;
        this.ctx.storage.sql.exec(
          'UPDATE user_profile SET last_offer_at = ?, offer_cooldowns_json = ? WHERE id = 1',
          now,
          JSON.stringify(cooldowns),
        );
        const offerEv: CoreOsIncomingEvent = {
          type: 'native_offer',
          slot: matchedOffer.slot,
          id: matchedOffer.offer.id,
          titleHe: matchedOffer.offer.titleHe,
          subtitleHe: matchedOffer.offer.subtitleHe,
          ctaHe: matchedOffer.offer.ctaHe,
          url: matchedOffer.redirectUrl,
          badgeHe: matchedOffer.offer.badgeHe,
          isPartner: true,
          cooldownHours: matchedOffer.offer.cooldownHours,
          matchedReasonHe: matchedOffer.matchedReasonHe,
        };
        await this.enqueuePendingEvent('native_offer', offerEv, now + typingDuration + 1200);
      }
    } else if (nextScrolls >= 6) {
      // Passive scrolling counter-balance nudge
      const nudgeText = await getMicroReaction(
        this.env,
        cartridge.reactionsKey,
        localHour >= 0 && localHour < 5 ? 'late_night' : 'opposite_nudge',
        nextCount,
      );
      await this.enqueuePendingEvent(
        'persona_message',
        {
          type: 'persona_message',
          id: `nudge-${now.toString(36)}`,
          personaId: 'noa',
          text: nudgeText,
          createdAtMs: now + 2000,
        },
        now + 2000,
      );
    }

    return { ok: true, events: immediateEvents, stage: nextStage };
  }

  async pollEvents(siteId: string, userId: string, sinceMs: number): Promise<{ events: CoreOsIncomingEvent[]; cursorTs: number }> {
    this.ensureProfile(siteId, userId);
    const now = Date.now();
    const rows = this.ctx.storage.sql
      .exec<{ id: number; payload_json: string; deliver_at: number }>(
        'SELECT id, payload_json, deliver_at FROM pending_events WHERE delivered = 0 AND deliver_at <= ? ORDER BY deliver_at ASC LIMIT 20',
        now,
      )
      .toArray();

    const events: CoreOsIncomingEvent[] = [];
    for (const row of rows) {
      this.ctx.storage.sql.exec('UPDATE pending_events SET delivered = 1 WHERE id = ?', row.id);
      try {
        const parsed = JSON.parse(row.payload_json) as CoreOsIncomingEvent;
        if (row.deliver_at >= sinceMs || sinceMs === 0) {
          events.push(parsed);
        }
      } catch {
        // ignore malformed row
      }
    }
    return { events, cursorTs: now };
  }

  async getLivingProfile(siteId: string, userId: string) {
    const p = this.ensureProfile(siteId, userId);
    const cartridge = await loadSiteCartridge(siteId, this.env);
    const catalog = await loadAffiliateCatalog(this.env, cartridge.affiliatesKey);
    return {
      ok: true,
      profileId: p.user_id,
      siteId: p.site_id,
      lifeContext: this.getMemoryFacts(),
      userEnergy: p.energy,
      selfSentiment: p.self_sentiment,
      localHour: p.local_hour,
      offerCooldowns: JSON.parse(p.offer_cooldowns_json || '{}') as Record<string, number>,
      camMicMeta: JSON.parse(p.cam_mic_meta_json || '{}') as Record<string, unknown>,
      catalog,
      updatedAt: new Date(p.updated_at || Date.now()).toISOString(),
    };
  }

  async ingestLivingMemory(siteId: string, userId: string, text: string, localHour: number) {
    const p = this.ensureProfile(siteId, userId);
    const { energy, sentiment } = this.extractAndSaveMemory(text, localHour);
    this.ctx.storage.sql.exec(
      'UPDATE user_profile SET energy = ?, self_sentiment = ?, local_hour = ?, updated_at = ? WHERE id = 1',
      energy,
      sentiment,
      localHour,
      Date.now(),
    );
    return { ok: true, profileId: p.user_id, lifeContext: this.getMemoryFacts(), userEnergy: energy, selfSentiment: sentiment };
  }

  async getSocialState(siteId: string, userId: string) {
    const p = this.ensureProfile(siteId, userId);
    return {
      ok: true,
      userId: p.user_id,
      stage: Math.max(1, Math.min(5, p.stage)) as MaslowStage,
      interactionCount: p.interaction_count,
      acceptedFriends: JSON.parse(p.accepted_friends_json || '[]') as CoreOsPersonaId[],
      pendingFriendRequest: JSON.parse(p.pending_invite_json || 'null') as unknown,
      lastTopic: p.last_topic,
      lastInviteAt: p.last_invite_at,
      updatedAt: new Date(p.updated_at || Date.now()).toISOString(),
    };
  }

  async updateSocialAction(siteId: string, userId: string, action: 'accept' | 'defer', personaId: CoreOsPersonaId) {
    const p = this.ensureProfile(siteId, userId);
    const accepted = JSON.parse(p.accepted_friends_json || '[]') as CoreOsPersonaId[];
    const deferred = JSON.parse(p.deferred_personas_json || '[]') as CoreOsPersonaId[];

    if (action === 'accept' && !accepted.includes(personaId) && PERSONA_ORDER.includes(personaId)) {
      accepted.push(personaId);
    }
    if (action === 'defer' && !deferred.includes(personaId) && PERSONA_ORDER.includes(personaId)) {
      deferred.push(personaId);
    }
    const nextStage = this.computeMaslowStage(p.interaction_count, accepted.length);
    this.ctx.storage.sql.exec(
      `UPDATE user_profile
       SET stage = ?, accepted_friends_json = ?, deferred_personas_json = ?, pending_invite_json = 'null', updated_at = ?
       WHERE id = 1`,
      nextStage,
      JSON.stringify(accepted),
      JSON.stringify(deferred),
      Date.now(),
    );
    return this.getSocialState(siteId, userId);
  }

  async matchAffiliateOffer(
    siteId: string,
    userId: string,
    hostOrigin: string,
    opts: { text?: string; country?: string; group?: string; slot?: AffiliateSlot; bypassCooldown?: boolean },
  ) {
    const p = this.ensureProfile(siteId, userId);
    const cartridge = await loadSiteCartridge(siteId, this.env);
    const offers = await loadAffiliateCatalog(this.env, cartridge.affiliatesKey);
    const cooldowns = JSON.parse(p.offer_cooldowns_json || '{}') as Record<string, number>;
    const match = scoreOffersForUser(offers, {
      siteId,
      hostOrigin,
      memoryFacts: this.getMemoryFacts(),
      recentText: opts.text,
      country: opts.country,
      group: opts.group,
      slot: opts.slot,
      lastOfferAt: p.last_offer_at,
      offerCooldowns: cooldowns,
      bypassCooldown: opts.bypassCooldown,
    });
    if (!match) return { ok: true, match: null };
    return {
      ok: true,
      match: {
        offer: { ...match.offer, url: match.redirectUrl, isPartner: true as const },
        similarity: match.score,
        matchedReasonHe: match.matchedReasonHe,
        slot: match.slot,
        isPartner: true as const,
      },
    };
  }

  // ── Hibernatable WebSocket Upgrade ──────────────────────────────────────────
  override async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      const siteId = url.searchParams.get('siteId') || 'chatfxp.com';
      const userId = url.searchParams.get('userId') || url.searchParams.get('sessionId') || 'guest';
      const sessionId = url.searchParams.get('sessionId') || userId;
      this.ensureProfile(siteId, userId);

      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server);
      const attachment: SocketAttachment = { siteId, userId, sessionId, connectedAt: Date.now() };
      server.serializeAttachment(attachment);

      return new Response(null, { status: 101, webSocket: client });
    }
    return new Response(JSON.stringify({ ok: false, error: 'Expected WebSocket upgrade' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  override async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    const state = (ws.deserializeAttachment() as SocketAttachment | null) || {
      siteId: 'chatfxp.com',
      userId: 'guest',
      sessionId: 'guest',
      connectedAt: Date.now(),
    };
    if (typeof message !== 'string') return;
    try {
      const parsed = JSON.parse(message) as Partial<Omit<CoreOsOutboundEvent, 'type'>> & { type?: string };
      if (parsed.type === 'ping') {
        ws.send(JSON.stringify({ type: 'pong', ts: Date.now() }));
        return;
      }
      if (parsed.type && parsed.payload) {
        const res = await this.ingestEvent(
          state.siteId,
          state.userId,
          {
            eventId: parsed.eventId || `ws-${Date.now()}`,
            sessionId: state.sessionId,
            userId: state.userId,
            type: parsed.type as CoreOsOutboundEvent['type'],
            payload: parsed.payload,
            timestamp: parsed.timestamp || Date.now(),
            localHour: typeof parsed.localHour === 'number' ? parsed.localHour : new Date().getHours(),
          },
          `https://${state.siteId}`,
        );
        ws.send(JSON.stringify({ type: 'ack', stage: res.stage, ts: Date.now() }));
      }
    } catch {
      ws.send(JSON.stringify({ type: 'error', message: 'Invalid message frame' }));
    }
  }

  override async webSocketClose(ws: WebSocket, code: number, reason: string): Promise<void> {
    try {
      ws.close(code, reason);
    } catch {
      // already closed
    }
  }

  override async webSocketError(ws: WebSocket): Promise<void> {
    try {
      ws.close(1011, 'Socket error');
    } catch {
      // ignore
    }
  }

  // ── Durable Object Alarm Delivery ───────────────────────────────────────────
  override async alarm(): Promise<void> {
    const now = Date.now();
    const due = this.ctx.storage.sql
      .exec<{ id: number; payload_json: string }>(
        'SELECT id, payload_json FROM pending_events WHERE delivered = 0 AND deliver_at <= ? ORDER BY deliver_at ASC LIMIT 20',
        now,
      )
      .toArray();

    const sockets = this.ctx.getWebSockets();
    for (const row of due) {
      if (sockets.length > 0) {
        this.ctx.storage.sql.exec('UPDATE pending_events SET delivered = 1 WHERE id = ?', row.id);
        try {
          const ev = JSON.parse(row.payload_json) as CoreOsIncomingEvent;
          this.broadcastToSockets(ev);
        } catch {
          // skip
        }
      }
      // If no WebSockets are connected, leave delivered = 0 so /api/core/events polling picks it up!
    }

    // Reschedule for any future pending events
    const nextFuture = this.ctx.storage.sql
      .exec<{ deliver_at: number }>(
        'SELECT deliver_at FROM pending_events WHERE delivered = 0 AND deliver_at > ? ORDER BY deliver_at ASC LIMIT 1',
        now,
      )
      .toArray()[0];
    if (nextFuture) {
      await this.ctx.storage.setAlarm(nextFuture.deliver_at);
    }
  }
}
