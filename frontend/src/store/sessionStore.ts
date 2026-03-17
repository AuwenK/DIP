import { create } from 'zustand';
import type { Question, SessionState, AnswerResponse } from '../api/sessions';

interface SessionStore {
  sessionId: string | null;
  currentQuestion: Question | null;
  sessionState: SessionState | null;
  lastAnswerResult: AnswerResponse | null;
  showFeedback: boolean;
  questionStartTime: number;

  setSession: (sessionId: string, question: Question, state: SessionState) => void;
  setQuestion: (question: Question) => void;
  setAnswerResult: (result: AnswerResponse) => void;
  dismissFeedback: () => void;
  resetSession: () => void;
  markQuestionStart: () => void;
  getTimeTaken: () => number;
}

export const useSessionStore = create<SessionStore>()((set, get) => ({
  sessionId: null,
  currentQuestion: null,
  sessionState: null,
  lastAnswerResult: null,
  showFeedback: false,
  questionStartTime: Date.now(),

  setSession: (sessionId, question, state) =>
    set({ sessionId, currentQuestion: question, sessionState: state, questionStartTime: Date.now() }),

  setQuestion: (question) =>
    set({ currentQuestion: question, questionStartTime: Date.now(), showFeedback: false }),

  setAnswerResult: (result) =>
    set({
      lastAnswerResult: result,
      showFeedback: true,
      sessionState: result.sessionState,
    }),

  dismissFeedback: () => set({ showFeedback: false }),

  resetSession: () =>
    set({
      sessionId: null,
      currentQuestion: null,
      sessionState: null,
      lastAnswerResult: null,
      showFeedback: false,
      questionStartTime: Date.now(),
    }),

  markQuestionStart: () => set({ questionStartTime: Date.now() }),

  getTimeTaken: () => Date.now() - get().questionStartTime,
}));
