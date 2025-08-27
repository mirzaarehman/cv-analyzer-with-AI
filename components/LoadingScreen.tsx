"use client"
import { Brain, FileText, Target, TrendingUp, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { Progress } from "./ui/progress";

// Loading Screen Component
export const LoadingScreen = ({ isLoading }: { isLoading: boolean }) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (isLoading) {
      const timer = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) {
            clearInterval(timer);
            return 100;
          }
          return prev + 2;
        });
      }, 50);

      return () => clearInterval(timer);
    } else {
      setProgress(0);
    }
  }, [isLoading]);

  if (!isLoading) return null;

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-blue-50 via-white to-indigo-50 z-50 flex items-center justify-center">
      <div className="text-center space-y-8">
        {/* Animated Logo */}
        <div className="relative">
          <div className="w-24 h-24 mx-auto bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center shadow-2xl animate-pulse">
            <Brain className="w-12 h-12 text-white" />
          </div>
          <div className="absolute -top-2 -right-2 w-8 h-8 bg-yellow-400 rounded-full flex items-center justify-center animate-bounce">
            <Zap className="w-4 h-4 text-yellow-800" />
          </div>
        </div>

        {/* Loading Text */}
        <div className="space-y-4">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            AI CV Analyzer
          </h1>
          <p className="text-lg text-gray-600 max-w-md mx-auto">
            Initializing intelligent resume analysis system...
          </p>
        </div>

        {/* Progress Bar */}
        <div className="w-80 mx-auto space-y-2">
          <Progress value={progress} className="h-2" />
          <p className="text-sm text-gray-500">{progress}% Complete</p>
        </div>

        {/* Feature Icons */}
        <div className="flex justify-center space-x-8 opacity-60">
          <div className="text-center">
            <Target className="w-8 h-8 mx-auto text-blue-500 mb-2" />
            <p className="text-xs text-gray-500">Smart Matching</p>
          </div>
          <div className="text-center">
            <TrendingUp className="w-8 h-8 mx-auto text-green-500 mb-2" />
            <p className="text-xs text-gray-500">Analytics</p>
          </div>
          <div className="text-center">
            <FileText className="w-8 h-8 mx-auto text-purple-500 mb-2" />
            <p className="text-xs text-gray-500">PDF & DOCX</p>
          </div>
        </div>
      </div>
    </div>
  );
};
