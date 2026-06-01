"use client";

import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

interface QuestionSidebarProps {
  questions: string[];
  setQuestions?: (questions: string[]) => void;
  onStartInterview?: () => void;
  isInterviewStarted?: boolean;
  currentIndex?: number;
}

const QuestionSidebar: React.FC<QuestionSidebarProps> = ({
  questions,
  setQuestions,
  onStartInterview,
  isInterviewStarted = false,
  currentIndex = -1,
}) => {
  const [newQuestion, setNewQuestion] = useState("");

  const addQuestion = () => {
    if (newQuestion.trim() && setQuestions) {
      setQuestions([...questions, newQuestion.trim()]);
      setNewQuestion("");
    }
  };

  const removeQuestion = (index: number) => {
    if (setQuestions) {
        const updated = [...questions];
        updated.splice(index, 1);
        setQuestions(updated);
    }
  };

  return (
    <div className="w-full h-full bg-white dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800 flex flex-col p-4">
      <h2 className="text-xl font-bold mb-4 text-zinc-900 dark:text-zinc-50">
        {isInterviewStarted ? "Interview Progress" : "Interview Setup"}
      </h2>

      {!isInterviewStarted ? (
        <>
          {/* Setup Mode */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Add Question
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addQuestion()}
                className="flex-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="e.g. Tell me about yourself"
              />
              <button
                onClick={addQuestion}
                disabled={!setQuestions}
                className="inline-flex items-center justify-center rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:opacity-50"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto mb-4 space-y-2">
            {questions.map((q, i) => (
              <div
                key={i}
                className="flex items-center justify-between p-3 rounded-md bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700"
              >
                <span className="text-sm text-zinc-800 dark:text-zinc-200">
                  {i + 1}. {q}
                </span>
                {setQuestions && (
                    <button
                    onClick={() => removeQuestion(i)}
                    className="text-zinc-400 hover:text-red-500 transition-colors"
                    >
                    <Trash2 size={16} />
                    </button>
                )}
              </div>
            ))}
            {questions.length === 0 && (
              <p className="text-center text-sm text-zinc-500 mt-10">
                No questions added yet.
              </p>
            )}
          </div>

          <button
            onClick={onStartInterview}
            disabled={questions.length === 0 || !onStartInterview}
            className="w-full rounded-md bg-green-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-green-500 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600"
          >
            Start Interview
          </button>
        </>
      ) : (
        // Interview Mode
        <div className="flex-1 overflow-y-auto space-y-2">
            {questions.map((q, i) => (
              <div
                key={i}
                className={`p-3 rounded-md border transition-all ${
                    i === currentIndex
                        ? "bg-blue-600 border-blue-500 text-white shadow-lg scale-105"
                        : i < currentIndex
                            ? "bg-green-900/30 border-green-800 text-gray-400"
                            : "bg-zinc-800/50 border-zinc-700 text-gray-400"
                }`}
              >
                <span className="text-sm font-medium">
                  {i + 1}. {q}
                </span>
              </div>
            ))}
        </div>
      )}
    </div>
  );
};

export default QuestionSidebar;
