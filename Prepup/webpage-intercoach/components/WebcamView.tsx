"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Webcam from "react-webcam";
import {
  FaceLandmarker,
  FilesetResolver,
  PoseLandmarker,
  DrawingUtils,
} from "@mediapipe/tasks-vision";

export type TrackingStatus = {
  isLookingAtCamera: boolean;
  isPostureCorrect: boolean;
  isLightingGood: boolean;
  gazeMessage: string;
  postureMessage: string;
  gestureMessage: string;
  lightingMessage: string;
};

interface WebcamViewProps {
  onStatusUpdate?: (status: TrackingStatus) => void;
}

const WebcamView: React.FC<WebcamViewProps> = ({ onStatusUpdate }) => {
  const webcamRef = useRef<Webcam>(null);
  const [faceLandmarker, setFaceLandmarker] = useState<FaceLandmarker | null>(null);
  const [poseLandmarker, setPoseLandmarker] = useState<PoseLandmarker | null>(null);
  const [webcamRunning, setWebcamRunning] = useState(false);
  const requestRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);

  // Load MediaPipe Models
  useEffect(() => {
    const loadModels = async () => {
      const filesetResolver = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
      );

      const face = await FaceLandmarker.createFromOptions(filesetResolver, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
          delegate: "GPU",
        },
        outputFaceBlendshapes: true,
        runningMode: "VIDEO",
        numFaces: 1,
      });
      setFaceLandmarker(face);

      const pose = await PoseLandmarker.createFromOptions(filesetResolver, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
          delegate: "GPU",
        },
        runningMode: "VIDEO",
        numPoses: 1,
      });
      setPoseLandmarker(pose);
    };

    loadModels();
  }, []);

  const processFrame = useCallback(() => {
    if (
      webcamRef.current &&
      webcamRef.current.video &&
      webcamRef.current.video.readyState === 4 &&
      faceLandmarker &&
      poseLandmarker
    ) {
      const video = webcamRef.current.video;
      const startTimeMs = performance.now();
      frameCountRef.current += 1;

      // Detect Gaze
      const faceResult = faceLandmarker.detectForVideo(video, startTimeMs);
      let isLookingAtCamera = true;
      let gazeMessage = "Looking at camera";

      if (faceResult.faceBlendshapes && faceResult.faceBlendshapes.length > 0) {
        const blendshapes = faceResult.faceBlendshapes[0].categories;

        // Helper to get score
        const getScore = (name: string) => blendshapes.find((b) => b.categoryName === name)?.score || 0;

        // Horizontal Gaze (Left/Right)
        const eyeLookInLeft = getScore("eyeLookInLeft");
        const eyeLookOutLeft = getScore("eyeLookOutLeft");
        const eyeLookInRight = getScore("eyeLookInRight");
        const eyeLookOutRight = getScore("eyeLookOutRight");

        // Vertical Gaze (Up/Down)
        const eyeLookUpLeft = getScore("eyeLookUpLeft");
        const eyeLookDownLeft = getScore("eyeLookDownLeft");
        const eyeLookUpRight = getScore("eyeLookUpRight");
        const eyeLookDownRight = getScore("eyeLookDownRight");

        // Thresholds (Stricter than before)
        const HORIZONTAL_THRESHOLD = 0.3;
        const VERTICAL_THRESHOLD = 0.3;

        const isLookingLeft = eyeLookInRight > HORIZONTAL_THRESHOLD || eyeLookOutLeft > HORIZONTAL_THRESHOLD;
        const isLookingRight = eyeLookInLeft > HORIZONTAL_THRESHOLD || eyeLookOutRight > HORIZONTAL_THRESHOLD;
        const isLookingUp = eyeLookUpLeft > VERTICAL_THRESHOLD || eyeLookUpRight > VERTICAL_THRESHOLD;
        const isLookingDown = eyeLookDownLeft > VERTICAL_THRESHOLD || eyeLookDownRight > VERTICAL_THRESHOLD;

        if (isLookingLeft || isLookingRight || isLookingUp || isLookingDown) {
             isLookingAtCamera = false;
             gazeMessage = "Eye contact lost";
        }
      }

      // Detect Posture
      const poseResult = poseLandmarker.detectForVideo(video, startTimeMs);
      let isPostureCorrect = true;
      let postureMessage = "Posture is good";
      let gestureMessage = "";

      if (poseResult.landmarks && poseResult.landmarks.length > 0) {
        const landmarks = poseResult.landmarks[0];
        const leftShoulder = landmarks[11];
        const rightShoulder = landmarks[12];
        const nose = landmarks[0];

        // 1. Check Shoulder Level (y-coordinate difference)
        const shoulderDiff = Math.abs(leftShoulder.y - rightShoulder.y);
        if (shoulderDiff > 0.04) { // Stricter threshold
          isPostureCorrect = false;
          postureMessage = "Shoulders not level";
        }

        // 2. Check Slouching / Vertical Position
        // If shoulders are too low in the frame (y > 0.8)
        if (leftShoulder.y > 0.8 || rightShoulder.y > 0.8) {
             isPostureCorrect = false;
             postureMessage = "Sit up straight";
        }

        // 3. Centering (Stricter)
        if (nose.x < 0.35 || nose.x > 0.65) {
            isPostureCorrect = false;
            postureMessage = "Center yourself";
        }

        // 4. Distance Check (using shoulder width)
        const shoulderWidth = Math.abs(leftShoulder.x - rightShoulder.x);
        if (shoulderWidth < 0.2) {
            isPostureCorrect = false;
            postureMessage = "Too far from camera";
        } else if (shoulderWidth > 0.8) {
             isPostureCorrect = false;
             postureMessage = "Too close to camera";
        }

        // 5. Hand-Face Overlap Check (Nervousness)
        const leftWrist = landmarks[15];
        const rightWrist = landmarks[16];

        // Simple Euclidean distance check
        // We use nose as reference for face center
        const distLeft = Math.sqrt(Math.pow(leftWrist.x - nose.x, 2) + Math.pow(leftWrist.y - nose.y, 2));
        const distRight = Math.sqrt(Math.pow(rightWrist.x - nose.x, 2) + Math.pow(rightWrist.y - nose.y, 2));

        if (distLeft < 0.15 || distRight < 0.15) {
            gestureMessage = "Don't cover your face";
        }
      }

      // Check Lighting (Low-Resource Mode)
      // We check every 30 frames to save performance
      let lightingMessage = "Lighting is good";
      let isLightingGood = true;

      if (frameCountRef.current % 30 === 0) {
        const canvas = webcamRef.current.getCanvas();
        if (canvas) {
            const ctx = canvas.getContext('2d');
            if (ctx) {
                // We sample a small center area to avoid borders
                const width = canvas.width;
                const height = canvas.height;
                const sampleWidth = Math.floor(width / 2);
                const sampleHeight = Math.floor(height / 2);
                const startX = Math.floor((width - sampleWidth) / 2);
                const startY = Math.floor((height - sampleHeight) / 2);

                const imageData = ctx.getImageData(startX, startY, sampleWidth, sampleHeight);
                const data = imageData.data;
                let colorSum = 0;

                // Sample every 10th pixel for speed
                let count = 0;
                for(let x = 0, len = data.length; x < len; x+=40) {
                    const r = data[x];
                    const g = data[x+1];
                    const b = data[x+2];
                    const avg = (r+g+b)/3;
                    colorSum += avg;
                    count++;
                }

                const brightness = Math.floor(colorSum / count);
                if (brightness < 50) { // Threshold for dark environment
                    isLightingGood = false;
                    lightingMessage = "Lighting is poor";
                }
            }
        }
      }

      if (onStatusUpdate) {
        onStatusUpdate({
          isLookingAtCamera,
          isPostureCorrect,
          isLightingGood,
          gazeMessage,
          postureMessage,
          gestureMessage,
          lightingMessage
        });
      }
    }
    requestRef.current = requestAnimationFrame(processFrame);
  }, [faceLandmarker, poseLandmarker, onStatusUpdate]);

  useEffect(() => {
    if (webcamRunning) {
      requestRef.current = requestAnimationFrame(processFrame);
    } else {
      cancelAnimationFrame(requestRef.current);
    }
    return () => cancelAnimationFrame(requestRef.current);
  }, [webcamRunning, processFrame]);

  return (
    <div className="relative w-full h-full bg-black rounded-lg overflow-hidden">
      <Webcam
        ref={webcamRef}
        className="w-full h-full object-cover transform scale-x-[-1]" // Mirror the video
        onUserMedia={() => setWebcamRunning(true)}
        mirrored={true}
        screenshotFormat="image/jpeg"
      />
    </div>
  );
};

export default WebcamView;
