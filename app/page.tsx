'use client';

import { useState, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileText, Download, Loader2, AlertCircle, CheckCircle2, Brain } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import Footer from '@/components/Footer';
import { LoadingScreen } from '@/components/LoadingScreen';
import Header from '@/components/Header';

interface AnalysisResult {
  candidateName: string;
  matchPercentage: number;
  keySkillsPresent: string[];
  missingSkills: string[];
  notes: string;
  fileName: string;
}

export default function Home() {
  const [jobDescription, setJobDescription] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [results, setResults] = useState<AnalysisResult[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  // Simulate initial loading
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsInitialLoading(false);
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const validFiles = acceptedFiles.filter(file =>
      file.type === 'application/pdf' ||
      file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    setFiles(prev => [...prev, ...validFiles]);
    setError('');
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']
    },
    multiple: true
  });

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const analyzeResumes = async () => {
    if (!jobDescription.trim()) {
      setError('Please enter a job description');
      return;
    }
    if (files.length === 0) {
      setError('Please upload at least one resume');
      return;
    }

    setIsAnalyzing(true);
    setError('');
    setProgress(0);
    setResults([]);

    try {
      const formData = new FormData();
      formData.append('jobDescription', jobDescription);
      files.forEach(file => formData.append('files', file));

      const response = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Analysis failed');
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No response stream');

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = JSON.parse(line.slice(6));
            if (data.progress) {
              setProgress(data.progress);
            }
            if (data.result) {
              setResults(prev => [...prev, data.result]);
            }
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred during analysis');
    } finally {
      setIsAnalyzing(false);
      setProgress(0);
    }
  };

  const downloadExcel = async () => {
    try {
      const response = await fetch('/api/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ results }),
      });

      if (!response.ok) throw new Error('Export failed');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'cv-analysis-report.xlsx';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      setError('Failed to export Excel file');
    }
  };

  const getMatchColor = (percentage: number) => {
    if (percentage >= 80) return 'text-green-600 bg-green-50 border-green-200';
    if (percentage >= 50) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  const getMatchBadgeColor = (percentage: number) => {
    if (percentage >= 80) return 'bg-green-100 text-green-800 hover:bg-green-200';
    if (percentage >= 50) return 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200';
    return 'bg-red-100 text-red-800 hover:bg-red-200';
  };

  return (
    <>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
        <LoadingScreen isLoading={isInitialLoading} />
        <Header />
        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
            {/* Job Description Card */}
            <Card className="shadow-xl border-0 bg-white/80 backdrop-blur-sm hover:shadow-2xl transition-all duration-300">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-3 text-2xl">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <FileText className="h-6 w-6 text-blue-600" />
                  </div>
                  Job Description
                </CardTitle>
                <CardDescription className="text-base">
                  Paste your job requirements to match against candidate profiles
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Textarea
                  placeholder="Enter the job description here... Include required skills, experience, qualifications, and responsibilities."
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  className="min-h-[240px] resize-none border-gray-200 focus:border-blue-500 focus:ring-blue-500 text-base leading-relaxed"
                />
                <div className="mt-4 flex items-center justify-between text-sm text-gray-500">
                  <span>{jobDescription.length} characters</span>
                  <span>Minimum 50 characters recommended</span>
                </div>
              </CardContent>
            </Card>

            {/* Upload Card */}
            <Card className="shadow-xl border-0 bg-white/80 backdrop-blur-sm hover:shadow-2xl transition-all duration-300">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-3 text-2xl">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <Upload className="h-6 w-6 text-green-600" />
                  </div>
                  Upload Resumes
                </CardTitle>
                <CardDescription className="text-base">
                  Support for PDF and DOCX files • Up to 100 files per batch
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div
                  {...getRootProps()}
                  className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-300 ${isDragActive
                      ? 'border-blue-400 bg-blue-50 scale-105'
                      : 'border-gray-300 hover:border-blue-400 hover:bg-blue-50'
                    }`}
                >
                  <input {...getInputProps()} />
                  <div className="space-y-4">
                    <div className="mx-auto w-16 h-16 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full flex items-center justify-center">
                      <Upload className="h-8 w-8 text-white" />
                    </div>
                    {isDragActive ? (
                      <p className="text-blue-600 text-lg font-medium">Drop the files here...</p>
                    ) : (
                      <div>
                        <p className="text-gray-700 text-lg font-medium mb-2">
                          Drag & drop resume files here
                        </p>
                        <p className="text-gray-500">or click to browse files</p>
                        <p className="text-sm text-gray-400 mt-2">PDF and DOCX files only</p>
                      </div>
                    )}
                  </div>
                </div>

                {files.length > 0 && (
                  <div className="mt-6">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-medium text-gray-900">Uploaded Files ({files.length})</h4>
                      <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                        {files.length} files ready
                      </Badge>
                    </div>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {files.map((file, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                          <div className="flex items-center space-x-3">
                            <FileText className="h-5 w-5 text-gray-400" />
                            <span className="text-sm text-gray-700 truncate flex-1">{file.name}</span>
                            <span className="text-xs text-gray-500">{(file.size / 1024).toFixed(1)} KB</span>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeFile(index)}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50 ml-2"
                          >
                            ×
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {error && (
            <Alert className="mb-8 border-red-200 bg-red-50 shadow-lg">
              <AlertCircle className="h-5 w-5 text-red-600" />
              <AlertDescription className="text-red-800 text-base">{error}</AlertDescription>
            </Alert>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <Button
              onClick={analyzeResumes}
              disabled={isAnalyzing || !jobDescription.trim() || files.length === 0}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-12 py-4 text-lg shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105"
              size="lg"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="mr-3 h-6 w-6 animate-spin" />
                  Analyzing {files.length} Resume{files.length !== 1 ? 's' : ''}...
                </>
              ) : (
                <>
                  <Brain className="mr-3 h-6 w-6" />
                  Analyze {files.length} Resume{files.length !== 1 ? 's' : ''}
                </>
              )}
            </Button>

            {results.length > 0 && (
              <Button
                onClick={downloadExcel}
                variant="outline"
                className="border-2 border-green-200 text-green-700 hover:bg-green-50 hover:border-green-300 px-12 py-4 text-lg shadow-lg hover:shadow-xl transition-all duration-300"
                size="lg"
              >
                <Download className="mr-3 h-6 w-6" />
                Download Excel Report
              </Button>
            )}
          </div>

          {/* Progress Card */}
          {isAnalyzing && (
            <Card className="mb-12 shadow-xl border-0 bg-white/90 backdrop-blur-sm">
              <CardContent className="pt-8">
                <div className="text-center mb-6">
                  <div className="inline-flex items-center space-x-2 text-blue-600 mb-2">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span className="font-medium">AI Analysis in Progress</span>
                  </div>
                  <p className="text-gray-600">Processing resumes with advanced AI algorithms...</p>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-gray-700">Analysis Progress</span>
                    <span className="text-blue-600 font-bold">{Math.round(progress)}%</span>
                  </div>
                  <Progress value={progress} className="h-3" />
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>Processing files...</span>
                    <span>{Math.round(progress * files.length / 100)} of {files.length} completed</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Results Section */}
          {results.length > 0 && (
            <Card className="shadow-2xl border-0 bg-white/90 backdrop-blur-sm">
              <CardHeader className="pb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-3xl flex items-center gap-3">
                      <div className="p-2 bg-green-100 rounded-lg">
                        <CheckCircle2 className="h-8 w-8 text-green-600" />
                      </div>
                      Analysis Results
                    </CardTitle>
                    <CardDescription className="text-lg mt-2">
                      {results.length} resume{results.length !== 1 ? 's' : ''} analyzed and ranked by match percentage
                    </CardDescription>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-gray-900">{results.length}</div>
                    <div className="text-sm text-gray-500">Candidates</div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="overflow-hidden rounded-xl border border-gray-200">
                  <div className="overflow-x-auto">
                    <div className="max-h-[600px] overflow-y-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-gradient-to-r from-gray-50 to-gray-100 sticky top-0 z-10">
                          <tr>
                            <th className="text-left p-4 font-semibold text-gray-900 border-b">Rank</th>
                            <th className="text-left p-4 font-semibold text-gray-900 border-b">Candidate</th>
                            <th className="text-left p-4 font-semibold text-gray-900 border-b">Match Score</th>
                            <th className="text-left p-4 font-semibold text-gray-900 border-b">Key Skills</th>
                            <th className="text-left p-4 font-semibold text-gray-900 border-b">Missing Skills</th>
                            <th className="text-left p-4 font-semibold text-gray-900 border-b">Notes</th>
                          </tr>
                        </thead>
                        <tbody>
                          {results
                            .sort((a, b) => b.matchPercentage - a.matchPercentage)
                            .map((result, index) => (
                              <tr key={index} className={`border-b hover:bg-gray-50 transition-colors ${getMatchColor(result.matchPercentage)}`}>
                                <td className="p-4">
                                  <div className="flex items-center">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${index === 0 ? 'bg-yellow-100 text-yellow-800' :
                                        index === 1 ? 'bg-gray-100 text-gray-800' :
                                          index === 2 ? 'bg-orange-100 text-orange-800' :
                                            'bg-blue-100 text-blue-800'
                                      }`}>
                                      {index + 1}
                                    </div>
                                  </div>
                                </td>
                                <td className="p-4">
                                  <div>
                                    <div className="font-semibold text-gray-900">{result.candidateName}</div>
                                    <div className="text-xs text-gray-500 mt-1">{result.fileName}</div>
                                  </div>
                                </td>
                                <td className="p-4">
                                  <Badge className={`${getMatchBadgeColor(result.matchPercentage)} text-sm font-bold px-3 py-1`}>
                                    {result.matchPercentage}%
                                  </Badge>
                                </td>
                                <td className="p-4">
                                  <div className="flex flex-wrap gap-1 max-w-xs">
                                    {result.keySkillsPresent.slice(0, 3).map((skill, i) => (
                                      <Badge key={i} variant="secondary" className="text-xs bg-emerald-100 text-emerald-800 hover:bg-emerald-200">
                                        {skill}
                                      </Badge>
                                    ))}
                                    {result.keySkillsPresent.length > 3 && (
                                      <Badge variant="secondary" className="text-xs bg-gray-100 text-gray-600">
                                        +{result.keySkillsPresent.length - 3} more
                                      </Badge>
                                    )}
                                  </div>
                                </td>
                                <td className="p-4">
                                  <div className="flex flex-wrap gap-1 max-w-xs">
                                    {result.missingSkills.slice(0, 3).map((skill, i) => (
                                      <Badge key={i} variant="secondary" className="text-xs bg-red-100 text-red-800 hover:bg-red-200">
                                        {skill}
                                      </Badge>
                                    ))}
                                    {result.missingSkills.length > 3 && (
                                      <Badge variant="secondary" className="text-xs bg-gray-100 text-gray-600">
                                        +{result.missingSkills.length - 3} more
                                      </Badge>
                                    )}
                                  </div>
                                </td>
                                <td className="p-4 max-w-sm">
                                  <p className="text-xs text-gray-600 line-clamp-3 leading-relaxed">{result.notes}</p>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
        {/* <Footer/> */}
      </div>
    </>
  );
}