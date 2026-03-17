import { apiClient } from './client';

export interface QuestionOption {
  A: string | null;
  B: string | null;
  C: string | null;
  D: string | null;
}

export interface Question {
  id: number;
  topicId: number;
  difficulty: number;
  type: 'mcq' | 'long';
  prompt: string;
  options: QuestionOption | null;
  imageUrl: string | null;
}

export interface SessionState {
  questionsAnswered: number;
  totalQuestions: number;
  correctCount: number;
  currentDifficulty: number;
  xpEarned: number;
  lives: number;
  status: string;
}

export interface StartSessionResponse {
  sessionId: string;
  question: Question;
  sessionState: SessionState;
}

export interface AnswerResponse {
  isCorrect: boolean;
  correctAnswer: string;
  explanation: string | null;
  xpEarned: number;
  nextQuestion: Question | null;
  sessionState: SessionState;
  difficultyUnavailable?: boolean;
}

export interface SessionCurrentResponse {
  question: Question | null;
  sessionState: SessionState;
}

export interface SummaryAnswer {
  question: {
    id: number;
    prompt: string;
    type: string;
    difficulty: number;
    imageUrl: string | null;
    options: QuestionOption | null;
  };
  userAnswer: string;
  isCorrect: boolean;
  correctAnswer: string;
  explanation: string | null;
  timeTakenMs: number | null;
}

export interface SessionSummary {
  session: {
    id: string;
    topicId: number;
    status: string;
    startedAt: number;
    endedAt: number | null;
    questionsAnswered: number;
    correctCount: number;
  };
  answers: SummaryAnswer[];
  xpEarned: number;
  livesLost: number;
  accuracyPercent: number;
}

export async function startSession(topicId: number): Promise<StartSessionResponse> {
  const res = await apiClient.post<StartSessionResponse>('/sessions', { topicId });
  return res.data;
}

export async function getSessionCurrent(sessionId: string): Promise<SessionCurrentResponse> {
  const res = await apiClient.get<SessionCurrentResponse>(`/sessions/${sessionId}`);
  return res.data;
}

export async function submitAnswer(
  sessionId: string,
  questionId: number,
  answer: string,
  timeTakenMs?: number
): Promise<AnswerResponse> {
  const res = await apiClient.post<AnswerResponse>(`/sessions/${sessionId}/answer`, {
    questionId,
    answer,
    timeTakenMs,
  });
  return res.data;
}

export async function abandonSession(sessionId: string): Promise<void> {
  await apiClient.post(`/sessions/${sessionId}/abandon`);
}

export async function getSessionSummary(sessionId: string): Promise<SessionSummary> {
  const res = await apiClient.get<SessionSummary>(`/sessions/${sessionId}/summary`);
  return res.data;
}
