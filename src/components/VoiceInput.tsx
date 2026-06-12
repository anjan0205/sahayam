import React, { useState, useEffect, useRef } from 'react';
import { FaMicrophone, FaStop, FaTrash, FaExclamationCircle, FaCheckCircle, FaVolumeUp } from 'react-icons/fa';

// Extend window interface for TypeScript
declare global {
  interface Window {
    SpeechRecognition?: any;
    webkitSpeechRecognition?: any;
  }
}

interface VoiceInputProps {
  currentValue: string;
  onTranscriptChange: (text: string) => void;
  onClear?: () => void;
  placeholderText?: string;
}

export type MicrophoneStatus = 'idle' | 'listening' | 'processing' | 'success' | 'error' | 'unsupported';

export default function VoiceInput({
  currentValue,
  onTranscriptChange,
  onClear,
  placeholderText = "మీ సమస్యను టైప్ చేయండి లేదా మైక్ బటన్ నొక్కి తెలుగులో మాట్లాడండి"
}: VoiceInputProps) {
  const [status, setStatus] = useState<MicrophoneStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  
  const recognitionRef = useRef<any>(null);
  const baseTextRef = useRef<string>('');
  const statusTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Initialize Web Speech Recognition
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setStatus('unsupported');
      return;
    }

    const rec = new SpeechRecognition();
    rec.lang = 'te-IN';
    rec.continuous = false;
    rec.interimResults = true;

    rec.onstart = () => {
      setStatus('listening');
      setErrorMessage(null);
      setInterimTranscript('');
      baseTextRef.current = currentValue;
    };

    rec.onresult = (event: any) => {
      setStatus('processing');
      let localInterim = '';
      let localFinal = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcriptText = result[0].transcript;
        if (result.isFinal) {
          localFinal += transcriptText;
        } else {
          localInterim += transcriptText;
        }
      }

      setInterimTranscript(localInterim);

      const separator = baseTextRef.current ? ' ' : '';
      const updatedText = baseTextRef.current + separator + localFinal;
      
      // Update parent component with final text so far
      onTranscriptChange(updatedText);
    };

    rec.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      let friendlyError = '';
      
      switch (event.error) {
        case 'not-allowed':
          friendlyError = 'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. దయచేసి సెట్టింగ్స్ లో అనుమతించండి. (Microphone permission denied.)';
          break;
        case 'no-speech':
          friendlyError = 'మీరు మాట్లాడింది అర్థం కాలేదు. దయచేసి మైక్ నొక్కి మళ్లీ చెప్పండి. (Speech not recognized. Please try again.)';
          break;
        case 'service-not-allowed':
          friendlyError = 'వాయిస్ సర్వీస్ అనుమతించబడలేదు. (Speech service not allowed.)';
          break;
        case 'network':
          friendlyError = 'నెట్‌వర్క్ కనెక్షన్ లోపం. దయచేసి ఇంటర్నెట్ తనిఖీ చేయండి. (Network error.)';
          break;
        default:
          friendlyError = 'వాయిస్ టైపింగ్ లో ఏదో సమస్య వచ్చింది. (Voice input error.)';
      }
      
      setErrorMessage(friendlyError);
      setStatus('error');

      // Clear error after 5 seconds to restore clean UI
      if (statusTimeoutRef.current) clearTimeout(statusTimeoutRef.current);
      statusTimeoutRef.current = setTimeout(() => {
        setStatus('idle');
        setErrorMessage(null);
      }, 5000);
    };

    rec.onend = () => {
      // If we are still processing, transition to success. Otherwise idle or error is preserved.
      setStatus((prevStatus) => {
        if (prevStatus === 'processing' || prevStatus === 'listening') {
          // Play Synthesis confirmation read back
          speakFeedback();
          
          if (statusTimeoutRef.current) clearTimeout(statusTimeoutRef.current);
          statusTimeoutRef.current = setTimeout(() => {
            setStatus('idle');
          }, 3000);
          
          return 'success';
        }
        return prevStatus;
      });
      setInterimTranscript('');
    };

    recognitionRef.current = rec;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      if (statusTimeoutRef.current) {
        clearTimeout(statusTimeoutRef.current);
      }
    };
  }, [currentValue, onTranscriptChange]);

  const toggleListening = () => {
    if (status === 'unsupported') return;

    if (status === 'listening' || status === 'processing') {
      recognitionRef.current?.stop();
    } else {
      try {
        recognitionRef.current?.start();
      } catch (err) {
        console.error('Failed to start recognition:', err);
        recognitionRef.current?.abort();
        setTimeout(() => {
          recognitionRef.current?.start();
        }, 100);
      }
    }
  };

  const speakFeedback = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance("మీ అభ్యర్థన నమోదు చేయబడింది. దయచేసి తనిఖీ చేయండి.");
      utterance.lang = 'te-IN';
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div className="w-full flex flex-col space-y-2">
      {/* Voice controls & status display */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-gray-50 border border-gray-200 rounded-xl">
        <div className="flex items-center space-x-2">
          {/* Main Action Button */}
          {status !== 'unsupported' ? (
            <button
              type="button"
              onClick={toggleListening}
              aria-label={status === 'listening' || status === 'processing' ? "Stop recording" : "Speak in Telugu"}
              className={`flex items-center justify-center p-3 rounded-full shadow-md transition-all active:scale-95 duration-200 min-h-[52px] min-w-[52px] ${
                status === 'listening' || status === 'processing'
                  ? 'bg-red-600 text-white animate-pulse'
                  : 'bg-primary text-white hover:bg-blue-700'
              }`}
            >
              {status === 'listening' || status === 'processing' ? (
                <FaStop className="text-xl" />
              ) : (
                <FaMicrophone className="text-xl animate-bounce" />
              )}
            </button>
          ) : (
            <div className="flex items-center justify-center p-3 rounded-full bg-gray-300 text-gray-500 cursor-not-allowed min-h-[52px] min-w-[52px]">
              <FaMicrophone className="text-xl" />
            </div>
          )}

          {/* Guide Label / Status Text */}
          <div className="flex flex-col">
            <span className="text-sm font-bold text-gray-700">
              {status === 'listening' && 'వింటున్నాము... (Listening...)'}
              {status === 'processing' && 'అనువదిస్తున్నాము... (Processing...)'}
              {status === 'success' && 'విజయవంతమైంది! (Voice text added!)'}
              {status === 'error' && 'లోపం సంభవించింది (Error)'}
              {status === 'unsupported' && 'సపోర్ట్ లేదు (Unsupported)'}
              {status === 'idle' && 'తెలుగులో మాట్లాడండి (Speak in Telugu)'}
            </span>
            <span className="text-xs text-gray-500">
              {status === 'listening' || status === 'processing'
                ? 'దయచేసి మైక్ లో స్పష్టంగా మాట్లాడండి'
                : 'మైక్ నొక్కి తెలుగులో చెప్పండి'}
            </span>
          </div>
        </div>

        {/* Action icons (Clear & Playback options) */}
        <div className="flex items-center space-x-2">
          {currentValue && (
            <>
              {/* Playback Voice */}
              <button
                type="button"
                onClick={speakFeedback}
                title="స్వర సహాయం వినండి (Hear Voice Guide)"
                className="p-2.5 bg-blue-50 text-primary rounded-lg border border-blue-200 hover:bg-blue-100 active:scale-95 min-w-[44px] min-h-[44px] flex items-center justify-center"
              >
                <FaVolumeUp className="text-lg" />
              </button>

              {/* Clear field */}
              {onClear && (
                <button
                  type="button"
                  onClick={onClear}
                  title="క్లియర్ చేయండి (Clear Text)"
                  className="p-2.5 bg-red-50 text-red-600 rounded-lg border border-red-200 hover:bg-red-100 active:scale-95 min-w-[44px] min-h-[44px] flex items-center justify-center"
                >
                  <FaTrash className="text-lg" />
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Pulsing Visual Waveform Animation during listening */}
      {(status === 'listening' || status === 'processing') && (
        <div className="flex items-center justify-center space-x-1.5 py-2.5 bg-blue-50 rounded-lg border border-blue-100">
          <div className="w-1.5 h-6 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
          <div className="w-1.5 h-10 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
          <div className="w-1.5 h-8 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.3s' }}></div>
          <div className="w-1.5 h-11 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
          <div className="w-1.5 h-7 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.5s' }}></div>
          <div className="w-1.5 h-4 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.6s' }}></div>
          <span className="text-xs font-semibold text-primary ml-2">Telugu Speech Waveform</span>
        </div>
      )}

      {/* Error state message banner */}
      {status === 'error' && errorMessage && (
        <div className="flex items-center space-x-2 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm font-medium">
          <FaExclamationCircle className="flex-shrink-0 text-lg" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Fallback unsupported message */}
      {status === 'unsupported' && (
        <div className="flex items-start space-x-2 p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-lg text-sm font-medium">
          <FaExclamationCircle className="flex-shrink-0 text-lg mt-0.5" />
          <div>
            <p className="font-bold text-amber-950">వాయిస్ ఇన్పుట్ ఈ బ్రౌజర్‌లో అందుబాటులో లేదు.</p>
            <p className="text-xs text-amber-900 mt-1">
              దయచేసి గూగుల్ క్రోమ్ (Google Chrome) బ్రౌజర్ ఉపయోగించండి లేదా క్రింది బాక్సులో నేరుగా టైప్ చేయండి.
            </p>
          </div>
        </div>
      )}

      {/* Live Interim Transcript display */}
      {interimTranscript && (
        <div className="p-3 bg-slate-50 border border-dashed border-gray-300 rounded-lg italic text-gray-600 text-sm">
          <span className="font-bold text-gray-500 not-italic mr-1.5">లైవ్ వాయిస్ ప్రివ్యూ:</span>
          {interimTranscript}
        </div>
      )}
    </div>
  );
}
