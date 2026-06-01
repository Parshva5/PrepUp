"use client";

import React, { useState, useEffect, useRef } from "react";
import WebcamView, { TrackingStatus } from "./WebcamView";
import QuestionSidebar from "./QuestionSidebar";

interface Feedback {
    rating: number;
    feedback: string;
    betterAnswer: string;
}

interface QuestionResult {
    question: string;
    answer: string;
    feedback: Feedback;
}

interface InterviewSessionProps {
    questions: string[];
    onExit: () => void;
}

const InterviewSession: React.FC<InterviewSessionProps> = ({ questions, onExit }) => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [recognition, setRecognition] = useState<any>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [trackingStatus, setTrackingStatus] = useState<TrackingStatus>({
    isLookingAtCamera: true,
    isPostureCorrect: true,
    isLightingGood: true,
    gazeMessage: "Looking at camera",
    postureMessage: "Posture is good",
    gestureMessage: "",
    lightingMessage: "Lighting is good"
  });

  const [translatedQuestion, setTranslatedQuestion] = useState<string | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [results, setResults] = useState<QuestionResult[]>([]);
  const [showReportCard, setShowReportCard] = useState(false);
  const [inputLanguage, setInputLanguage] = useState("en-US");

  useEffect(() => {
    if (typeof window !== "undefined" && "webkitSpeechRecognition" in window) {
      const speechRecognition = new (window as any).webkitSpeechRecognition();
      speechRecognition.continuous = true;
      speechRecognition.interimResults = true;
      speechRecognition.lang = inputLanguage;

      speechRecognition.onresult = (event: any) => {
        let finalTranscript = "";
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          }
        }
        setTranscript((prev) => prev + " " + finalTranscript);
      };

      setRecognition(speechRecognition);
    }
  }, [inputLanguage]); // Re-initialize when language changes

  // Text-to-Speech when question changes
  useEffect(() => {
    if (showReportCard || currentQuestionIndex >= questions.length) return;

    const speakQuestion = () => {
        const question = questions[currentQuestionIndex];
        const utterance = new SpeechSynthesisUtterance(question);
        utterance.rate = 0.9;
        window.speechSynthesis.cancel(); // Cancel any previous speech
        window.speechSynthesis.speak(utterance);
    };

    // Slight delay to ensure it doesn't conflict with other sounds or page load
    const timeout = setTimeout(speakQuestion, 500);

    return () => {
        clearTimeout(timeout);
        window.speechSynthesis.cancel();
    }
  }, [currentQuestionIndex, showReportCard, questions]);


  const startRecording = () => {
    setTranscript("");
    setIsRecording(true);
    // Ensure the latest language is set before starting
    if (recognition) {
        recognition.lang = inputLanguage;
        recognition.start();
    }
  };

  const stopRecording = async () => {
    setIsRecording(false);
    recognition?.stop();
    await analyzeAnswer();
  };

  const analyzeAnswer = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/analyze-answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: questions[currentQuestionIndex],
          answer: transcript,
        }),
      });
      const data = await res.json();
      setFeedback(data);
    } catch (error) {
      console.error("Error analyzing answer:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const nextQuestion = () => {
    if (feedback) {
        setResults([...results, {
            question: questions[currentQuestionIndex],
            answer: transcript,
            feedback: feedback
        }]);
    }

    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setFeedback(null);
      setTranscript("");
      setTranslatedQuestion(null);
    } else {
        setShowReportCard(true);
    }
  };

  const translateToGujarati = async () => {
      setIsTranslating(true);
      try {
          const res = await fetch("/api/translate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                  text: questions[currentQuestionIndex],
                  targetLanguage: "Gujarati"
              })
          });
          const data = await res.json();
          setTranslatedQuestion(data.translation);
      } catch (error) {
          console.error("Translation failed", error);
      } finally {
          setIsTranslating(false);
      }
  }

  if (showReportCard) {
      return (
          <div className="flex flex-col h-screen bg-gray-900 text-white p-8 overflow-y-auto">
              <h1 className="text-4xl font-bold mb-8 text-center text-blue-400">Interview Report Card</h1>
              <div className="max-w-4xl mx-auto w-full space-y-8">
                  {results.map((result, index) => (
                      <div key={index} className="bg-gray-800 p-6 rounded-2xl border border-gray-700 shadow-xl">
                          <div className="flex justify-between items-start mb-4">
                              <h3 className="text-xl font-bold text-white">Q{index + 1}: {result.question}</h3>
                              <span className="text-2xl font-bold text-yellow-400">{result.feedback.rating}/10</span>
                          </div>
                          <div className="mb-4">
                              <p className="text-gray-400 text-sm mb-1">Your Answer:</p>
                              <p className="text-gray-300 italic">"{result.answer}"</p>
                          </div>
                          <div className="mb-4">
                              <p className="text-gray-400 text-sm mb-1">Feedback:</p>
                              <p className="text-white">{result.feedback.feedback}</p>
                          </div>
                          <div>
                              <p className="text-gray-400 text-sm mb-1">Better Answer:</p>
                              <p className="text-green-400">"{result.feedback.betterAnswer}"</p>
                          </div>
                      </div>
                  ))}
                  <div className="flex justify-center mt-8">
                      <button
                        onClick={onExit}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-xl transition-all"
                      >
                          Start New Session
                      </button>
                  </div>
              </div>
          </div>
      )
  }

  return (
    <div className="flex h-screen bg-gray-900 text-white overflow-hidden">
      {/* Sidebar */}
      <QuestionSidebar
        questions={questions}
        currentIndex={currentQuestionIndex}
        isInterviewStarted={true}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col p-6 gap-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold">Mock Interview Session</h2>
          <div className="flex items-center gap-4 flex-wrap">
            <div className={`px-4 py-2 rounded-full ${trackingStatus.isLookingAtCamera ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
              {trackingStatus.gazeMessage}
            </div>
            <div className={`px-4 py-2 rounded-full ${trackingStatus.isPostureCorrect ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
              {trackingStatus.postureMessage}
            </div>
            {trackingStatus.gestureMessage && (
                 <div className="px-4 py-2 rounded-full bg-yellow-500/20 text-yellow-400">
                    {trackingStatus.gestureMessage}
                 </div>
            )}
            {!trackingStatus.isLightingGood && (
                 <div className="px-4 py-2 rounded-full bg-yellow-500/20 text-yellow-400">
                    {trackingStatus.lightingMessage}
                 </div>
            )}
          </div>
        </div>

        {/* Webcam Area */}
        <div className="flex-1 relative bg-black rounded-2xl overflow-hidden shadow-2xl border border-gray-800">
           <WebcamView onStatusUpdate={setTrackingStatus} />

           {/* Question Overlay */}
           <div className="absolute top-6 left-6 right-6 bg-black/60 backdrop-blur-md p-6 rounded-xl border border-white/10 flex flex-col gap-2">
              <h3 className="text-xl font-semibold text-gray-200">Current Question:</h3>
              <p className="text-2xl font-bold mt-2 text-white">{questions[currentQuestionIndex]}</p>

              {translatedQuestion && (
                  <p className="text-xl font-medium text-blue-300 mt-1">{translatedQuestion}</p>
              )}

              <button
                onClick={translateToGujarati}
                disabled={isTranslating}
                className="self-start mt-2 text-sm bg-gray-700 hover:bg-gray-600 text-white py-1 px-3 rounded-md transition-all disabled:opacity-50"
              >
                  {isTranslating ? "Translating..." : "Translate to Gujarati"}
              </button>
           </div>

           {/* Feedback Overlay */}
           {feedback && (
             <div className="absolute inset-0 bg-black/80 backdrop-blur-sm p-10 flex items-center justify-center z-20 overflow-y-auto">
               <div className="bg-gray-800 p-8 rounded-2xl max-w-2xl w-full border border-gray-700 shadow-2xl transform transition-all my-auto">
                  <h3 className="text-3xl font-bold mb-6 text-blue-400">AI Feedback</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                       <span className="text-gray-400">Rating</span>
                       <span className="text-2xl font-bold text-yellow-400">{feedback.rating}/10</span>
                    </div>
                    <div>
                       <h4 className="font-semibold text-gray-300 mb-1">Analysis</h4>
                       <p className="text-gray-400 leading-relaxed">{feedback.feedback}</p>
                    </div>
                     <div>
                       <h4 className="font-semibold text-gray-300 mb-1">Better Answer</h4>
                       <p className="text-gray-400 italic">"{feedback.betterAnswer}"</p>
                    </div>
                  </div>
                  <button
                    onClick={nextQuestion}
                    className="mt-8 w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-all"
                  >
                    {currentQuestionIndex < questions.length - 1 ? "Next Question" : "View Report Card"}
                  </button>
               </div>
             </div>
           )}
        </div>

        {/* Controls */}
        <div className="h-24 bg-gray-800 rounded-2xl flex items-center justify-between px-8 border border-gray-700 gap-4">
          <div className="flex-1 overflow-hidden">
             <div className="flex justify-between items-center mb-1">
                 <p className="text-gray-400 text-sm">Real-time Transcript:</p>
                 <select
                    value={inputLanguage}
                    onChange={(e) => setInputLanguage(e.target.value)}
                    className="bg-gray-700 text-white text-xs px-2 py-1 rounded border border-gray-600 focus:outline-none"
                    disabled={isRecording}
                 >
                     <option value="en-US">English (US)</option>
                     <option value="hi-IN">Hindi</option>
                     <option value="gu-IN">Gujarati</option>
                 </select>
             </div>
             <p className="text-white truncate max-w-3xl">{transcript || "Waiting for answer..."}</p>
          </div>

          <button
            onClick={isRecording ? stopRecording : startRecording}
            className={`px-8 py-4 rounded-xl font-bold text-lg transition-all transform hover:scale-105 flex-shrink-0 ${
              isRecording
                ? "bg-red-500 hover:bg-red-600 animate-pulse shadow-lg shadow-red-500/30"
                : "bg-green-500 hover:bg-green-600 shadow-lg shadow-green-500/30"
            }`}
          >
            {isRecording ? "Stop Answering" : "Start Answering"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default InterviewSession;
