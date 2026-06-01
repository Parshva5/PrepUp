"use client";

import React, { useState } from "react";
import QuestionSidebar from "../components/QuestionSidebar";
import InterviewSession from "../components/InterviewSession";
import WebcamView from "../components/WebcamView";

export default function Home() {
  const [questions, setQuestions] = useState<string[]>([]);
  const [isInterviewStarted, setIsInterviewStarted] = useState(false);

  const handleStartInterview = () => {
    if (questions.length > 0) {
      setIsInterviewStarted(true);
    }
  };

  const handleExitInterview = () => {
    setIsInterviewStarted(false);
  };

  return (
    <div className="flex h-screen w-full bg-zinc-50 dark:bg-black overflow-hidden">
      {!isInterviewStarted ? (
        <>
          {/* Sidebar for Questions */}
          <div className="w-80 h-full flex-shrink-0">
            <QuestionSidebar
              questions={questions}
              setQuestions={setQuestions}
              onStartInterview={handleStartInterview}
              isInterviewStarted={isInterviewStarted}
            />
          </div>

          {/* Main Preview Area */}
          <div className="flex-1 flex flex-col items-center justify-center p-8 relative">
            <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50 mb-6">
              Interview Coach Setup
            </h1>
            <p className="text-zinc-600 dark:text-zinc-400 mb-8 max-w-lg text-center">
              Add your interview questions in the sidebar. When you're ready, click "Start Interview" to begin your practice session with AI feedback.
            </p>

            {/* Webcam Preview */}
            <div className="w-full max-w-2xl aspect-video bg-black rounded-xl overflow-hidden shadow-2xl relative">
               <WebcamView
                 onStatusUpdate={(status) => {
                   // Just local preview feedback if desired, or nothing until interview starts
                 }}
               />
               <div className="absolute bottom-4 left-4 bg-black/50 text-white px-3 py-1 rounded text-sm backdrop-blur-sm">
                  Camera Preview
               </div>
            </div>
          </div>
        </>
      ) : (
        // Active Interview Session
        <InterviewSession
          questions={questions}
          onExit={handleExitInterview}
        />
      )}
    </div>
  );
}
