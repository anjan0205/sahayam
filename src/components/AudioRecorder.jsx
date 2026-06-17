import React, { useState, useRef } from 'react';
import { FaMicrophone, FaStop, FaTrash } from 'react-icons/fa';

export default function AudioRecorder({ onRecordingComplete, onClear }) {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      chunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setAudioBlob(blob);
        setAudioUrl(url);
        if (onRecordingComplete) onRecordingComplete(blob);
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("Microphone access is required to record a voice note.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
    }
  };

  const clearRecording = () => {
    setAudioBlob(null);
    setAudioUrl(null);
    chunksRef.current = [];
    if (onClear) onClear();
  };

  return (
    <div className="w-full">
      {!audioBlob ? (
        <button
          type="button"
          onClick={isRecording ? stopRecording : startRecording}
          className={`w-full py-3 rounded-xl flex items-center justify-center gap-2 text-sm font-bold transition-all shadow-sm ${
            isRecording 
              ? 'bg-red-50 text-red-600 border border-red-200 animate-pulse'
              : 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200'
          }`}
        >
          {isRecording ? (
            <>
              <FaStop className="text-red-500" />
              Stop Recording
            </>
          ) : (
            <>
              <FaMicrophone className="text-slate-500" />
              Record Voice Note
            </>
          )}
        </button>
      ) : (
        <div className="flex flex-col gap-2 p-3 bg-blue-50 border border-blue-100 rounded-xl">
          <audio src={audioUrl} controls className="w-full h-10" />
          <button
            type="button"
            onClick={clearRecording}
            className="text-xs text-red-600 font-bold self-end flex items-center gap-1 hover:text-red-700 transition"
          >
            <FaTrash />
            Delete Recording
          </button>
        </div>
      )}
    </div>
  );
}
