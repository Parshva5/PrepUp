# Implementation Guide: InterviewFlow

## Project Title
**InterviewFlow: Non-Verbal AI Coach for Rural Students**

## Problem & Solution
*   **Problem:** Students from rural backgrounds often possess strong technical skills but struggle in interviews due to poor body language, lack of eye contact, and low confidence.
*   **Solution:** An AI-powered interview practice platform that analyzes live video to provide real-time feedback on non-verbal cues like eye contact, smiling, and posture.

## Architecture
```mermaid
graph TD
    A[Student/Webcam] -->|Live Stream| B[Frontend (Streamlit/React)]
    B -->|Frame-by-Frame| C[MediaPipe Engine]
    C -->|Face Landmarks| D[Gaze Tracking & Emotion]
    C -->|Pose Landmarks| E[Posture Analysis]
    D & E -->|Landmark Data| F[Heuristic Logic]
    F -->|Real-time Alerts| B
    B -->|Feedback Overlay| A
    F -->|Session Summary| G[Report Generator]
```

## Tech Stack
*   **Frontend/UI:** **Streamlit** (Highly recommended for Python-based CV apps) or React.js.
*   **Core AI Library:** **Google MediaPipe** (Blazing fast, works on CPU).
*   **Language:** Python.
*   **Audio Analysis (Optional):** `PyAudio` or `librosa` for volume/clarity checks.

## Modules
1.  **Video Input Module:** Captures webcam feed.
2.  **Face Mesh Module:** Uses MediaPipe Face Mesh to map 468 landmarks on the face.
    *   *Key metrics:* Eye Aspect Ratio (EAR) for blinking/eye contact, Mouth Aspect Ratio (MAR) for smiling.
3.  **Pose Estimation Module:** Uses MediaPipe Pose to track shoulders and head position.
    *   *Key metrics:* Head tilt, slouching detection.
4.  **Logic/Feedback Engine:**
    *   *Rule:* If user looks away (pupil direction) > 5 seconds -> Alert: "Maintain Eye Contact".
    *   *Rule:* If mouth corners not lifted for 1 min -> Alert: "Don't forget to smile!".
5.  **Reporting Module:** Generates a "Confidence Score" at the end of the session.

## ML Model & Training
*   **Model:** **MediaPipe Solutions** (Face Mesh, Pose, Hands).
*   **Training:** **No training required.** These are pre-trained, highly efficient models.
*   **Customization:** You will write the **logic** (mathematical formulas) using the coordinates $(x, y, z)$ provided by the model.
    *   *Example:* Calculate the angle between eye corners and nose tip to determine head orientation.
*   **Dataset:** Not applicable since we use pre-trained models. If you want to train a custom "Nervousness Classifier", you would need a dataset of videos labeled "Nervous" vs. "Confident" (e.g., from YouTube interview clips), but this is overkill for a hackathon.

## Implementation Steps
1.  **Setup:** Install `streamlit`, `mediapipe`, `opencv-python`.
2.  **Prototype:** Create a Python script that opens the webcam and draws Face Mesh landmarks.
3.  **Feature 1 - Eye Contact:**
    *   Implement logic to track the iris position.
    *   Define a "safe zone" (looking at screen).
4.  **Feature 2 - Posture:**
    *   Track shoulder landmarks. If y-coordinate drops/slouches, trigger warning.
5.  **UI Integration:**
    *   Wrap the script in Streamlit `st.camera_input` or use `streamlit-webrtc` for real-time processing.
    *   Display live alerts on the sidebar.
