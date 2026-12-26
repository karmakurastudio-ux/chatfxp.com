import { useCallback, useEffect, useMemo, useState } from 'react';
import type { DailyNuggetCategory, DailyNuggetItem, NuggetVoteOption, QuizNugget } from '../data/dailyNuggetsPack';
import {
  getCategoryPoolCount,
  getNuggetForFeedSlot,
  getTodayDateKey,
  loadDailyNuggetsPack,
  loadNuggetsInteractionState,
  saveNuggetsInteractionState,
  selectDailyNuggetsQueue,
  type DailyNuggetsInteractionState,
} from '../services/dailyNuggetsService';

const NUGGETS_SYNC_EVENT = 'chatfxp-daily-nuggets-sync';

function normalizeQuizInput(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function useDailyFeedNuggets() {
  const pack = useMemo(() => loadDailyNuggetsPack(), []);
  const dateKey = pack.dateKey || getTodayDateKey();
  const [state, setState] = useState<DailyNuggetsInteractionState>(() =>
    loadNuggetsInteractionState(),
  );

  // Sync across multiple mounted feed instances cleanly without extra fetches
  useEffect(() => {
    const onSync = () => {
      setState(loadNuggetsInteractionState());
    };
    window.addEventListener(NUGGETS_SYNC_EVENT, onSync);
    return () => window.removeEventListener(NUGGETS_SYNC_EVENT, onSync);
  }, []);

  const commitState = useCallback(
    (updater: (prev: DailyNuggetsInteractionState) => DailyNuggetsInteractionState) => {
      setState((prev) => {
        const next = updater(prev);
        saveNuggetsInteractionState(next);
        window.dispatchEvent(new CustomEvent(NUGGETS_SYNC_EVENT));
        return next;
      });
    },
    [],
  );

  const queue = useMemo(
    () => selectDailyNuggetsQueue(pack, state),
    [pack, state],
  );

  const toggleLike = useCallback(
    (nuggetId: string) => {
      commitState((prev) => ({
        ...prev,
        likedIds: {
          ...prev.likedIds,
          [nuggetId]: !prev.likedIds[nuggetId],
        },
      }));
    },
    [commitState],
  );

  const toggleSave = useCallback(
    (nuggetId: string) => {
      commitState((prev) => ({
        ...prev,
        savedIds: {
          ...prev.savedIds,
          [nuggetId]: !prev.savedIds[nuggetId],
        },
      }));
    },
    [commitState],
  );

  const voteReaction = useCallback(
    (nuggetId: string, option: NuggetVoteOption) => {
      commitState((prev) => {
        const current = prev.votes[nuggetId];
        const nextVotes = { ...prev.votes };
        if (current === option) {
          delete nextVotes[nuggetId];
        } else {
          nextVotes[nuggetId] = option;
        }
        return { ...prev, votes: nextVotes };
      });
    },
    [commitState],
  );

  const answerQuiz = useCallback(
    (quiz: QuizNugget, rawAnswer: string): boolean => {
      const normalized = normalizeQuizInput(rawAnswer);
      const isCorrect =
        quiz.quizKind === 'multiple_choice'
          ? normalized === normalizeQuizInput(quiz.correctAnswer)
          : [quiz.correctAnswer, ...(quiz.acceptedInputs ?? [])].some(
              (acc) => normalizeQuizInput(acc) === normalized,
            );

      commitState((prev) => ({
        ...prev,
        quizResults: {
          ...prev.quizResults,
          [quiz.id]: { answer: rawAnswer.trim(), isCorrect },
        },
      }));
      return isCorrect;
    },
    [commitState],
  );

  const votePoll = useCallback(
    (nuggetId: string, optionId: string) => {
      commitState((prev) => ({
        ...prev,
        pollVotes: {
          ...prev.pollVotes,
          [nuggetId]: optionId,
        },
      }));
    },
    [commitState],
  );

  const toggleChallengeAccepted = useCallback(
    (nuggetId: string) => {
      commitState((prev) => ({
        ...prev,
        acceptedChallenges: {
          ...prev.acceptedChallenges,
          [nuggetId]: !prev.acceptedChallenges[nuggetId],
        },
      }));
    },
    [commitState],
  );

  const dismissCategoryForToday = useCallback(
    (category: DailyNuggetCategory) => {
      commitState((prev) => {
        const existing = prev.dismissedByDate[dateKey] ?? [];
        if (existing.includes(category)) return prev;
        return {
          ...prev,
          dismissedByDate: {
            ...prev.dismissedByDate,
            [dateKey]: [...existing, category],
          },
        };
      });
    },
    [commitState, dateKey],
  );

  const showAnotherInCategory = useCallback(
    (category: DailyNuggetCategory) => {
      commitState((prev) => {
        const dateOffsets = prev.categoryOffsetsByDate[dateKey] ?? {};
        const nextOffset = (dateOffsets[category] ?? 0) + 1;
        return {
          ...prev,
          categoryOffsetsByDate: {
            ...prev.categoryOffsetsByDate,
            [dateKey]: {
              ...dateOffsets,
              [category]: nextOffset,
            },
          },
        };
      });
    },
    [commitState, dateKey],
  );

  const getPoolCount = useCallback(
    (category: DailyNuggetCategory) => getCategoryPoolCount(pack, category),
    [pack],
  );

  const getNuggetAfterIndex = useCallback(
    (
      itemIndex: number,
      options?: { firstAfterIndex?: number; everyN?: number; queueOffset?: number },
    ): DailyNuggetItem | null => getNuggetForFeedSlot(queue, itemIndex, options),
    [queue],
  );

  return {
    dateKey,
    queue,
    state,
    toggleLike,
    toggleSave,
    voteReaction,
    answerQuiz,
    votePoll,
    toggleChallengeAccepted,
    dismissCategoryForToday,
    showAnotherInCategory,
    getPoolCount,
    getNuggetAfterIndex,
  };
}
