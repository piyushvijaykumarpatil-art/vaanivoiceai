import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, X, Loader2, StopCircle, Volume2, Zap } from 'lucide-react';
import type { LanguageCode, StudyMaterial, StudyMode } from '../types';
import { streamSolveQuestion } from '../services/studyService';
import { RichMathText } from './RichMathText';

interface QuestionSolverPanelProps {
  material: StudyMaterial;
  studyMode: StudyMode;
  language: LanguageCode;
  onAskInVoice: (question: string) => void;
}

/**
 * Per-question streaming solver panel for uploaded PDFs and physics/exam papers.
 * Lets students tap ONE question at a time (`Q1`, `Q2`, ...) to stream the solution
 * immediately instead of waiting for the entire paper to be solved at once.
 */
export const QuestionSolverPanel: React.FC<QuestionSolverPanelProps> = ({
  material,
  studyMode,
  language,
  onAskInVoice,
}) => {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [solution, setSolution] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const solutionCacheRef = useRef<Record<string, string>>({});

  // Reset panel when active material changes
  useEffect(() => {
    abortRef.current?.abort();
    setSelectedIndex(null);
    setSolution('');
    setIsStreaming(false);
    setError(null);
    solutionCacheRef.current = {};
  }, [material.id]);

  // Clean up pending stream on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const questions = material.extractedQuestions;
  if (!questions || questions.length === 0) return null;

  const stopStreaming = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  };

  const handleSolveQuestion = async (index: number) => {
    const question = questions[index];
    if (!question) return;

    abortRef.current?.abort();
    setSelectedIndex(index);
    setError(null);

    const cacheKey = `${material.id}:${studyMode}:${language}:${index}`;
    const cached = solutionCacheRef.current[cacheKey];
    if (cached) {
      setSolution(cached);
      setIsStreaming(false);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setSolution('');
    setIsStreaming(true);

    try {
      const fullText = await streamSolveQuestion({
        question,
        mode: studyMode,
        language,
        materialTitle: material.title,
        context: material.summary,
        signal: controller.signal,
        onChunk: (partial) => setSolution(partial),
      });
      solutionCacheRef.current[cacheKey] = fullText;
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to solve question.');
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setIsStreaming(false);
      }
    }
  };

  const activeQuestion = selectedIndex !== null ? questions[selectedIndex] : null;

  return (
    <div className="w-full max-w-2xl mx-auto mb-2 rounded-2xl border border-amber-500/25 bg-[#080D16]/90 p-2.5 backdrop-blur-xl shadow-lg">
      {/* Header + Question Pill Strip */}
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-300 flex-shrink-0 px-1">
          <Zap className="w-3 h-3 text-amber-400" />
          Solve 1 Q ({questions.length}):
        </span>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar flex-1 py-0.5">
          {questions.map((q, idx) => {
            const isActive = selectedIndex === idx;
            return (
              <button
                key={idx}
                type="button"
                title={q}
                onClick={() => handleSolveQuestion(idx)}
                className={`flex-shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                  isActive
                    ? 'bg-amber-500/25 border-amber-400 text-amber-100 shadow-sm shadow-amber-500/20'
                    : 'bg-slate-900/80 border-slate-700/80 text-slate-300 hover:border-amber-500/50 hover:text-amber-200'
                }`}
              >
                Q{idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Streaming Solution Card */}
      {selectedIndex !== null && activeQuestion && (
        <div className="mt-2 rounded-xl border border-slate-800 bg-[#05070B]/90 p-3 text-left">
          <div className="flex items-start justify-between gap-2 mb-2">
            <p className="text-xs font-semibold text-amber-200 leading-snug">
              Q{selectedIndex + 1}: {activeQuestion}
            </p>
            <div className="flex items-center gap-1 flex-shrink-0">
              {isStreaming ? (
                <button
                  type="button"
                  onClick={stopStreaming}
                  className="px-2 py-1 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <StopCircle className="w-3 h-3" />
                  Stop
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onAskInVoice(`Solve Q${selectedIndex + 1}: ${activeQuestion}`)}
                  className="px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                  title="Send this question to Vaani voice"
                >
                  <Volume2 className="w-3 h-3" />
                  Ask Voice
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  stopStreaming();
                  setSelectedIndex(null);
                }}
                aria-label="Close solution"
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {error ? (
            <p className="text-xs text-rose-300">{error}</p>
          ) : (
            <div className="max-h-52 overflow-y-auto text-xs text-slate-200 leading-relaxed pr-1">
              {solution ? (
                <RichMathText text={solution} />
              ) : isStreaming ? (
                <span className="inline-flex items-center gap-1.5 text-amber-300">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Streaming solution...
                </span>
              ) : null}
              {isStreaming && solution && (
                <span className="inline-block w-1.5 h-3.5 ml-0.5 align-middle bg-amber-400 animate-pulse" />
              )}
            </div>
          )}

          {!isStreaming && solution && (
            <div className="mt-1.5 flex items-center gap-1 text-[10px] text-slate-500">
              <Sparkles className="w-3 h-3 text-amber-400/70" />
              <span>Solved per-question via streaming Flash model</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
