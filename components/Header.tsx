import { Brain } from 'lucide-react'
import React from 'react'

const Header = () => {
    return (
        <div className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-800">
            <div className="absolute inset-0 bg-black/10"></div>
            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
                <div className="text-center">
                    <div className="flex justify-center mb-6">
                        <div className="p-4 bg-white/10 backdrop-blur-sm rounded-2xl">
                            <Brain className="w-16 h-16 text-white" />
                        </div>
                    </div>
                    <h1 className="text-5xl md:text-6xl font-bold text-white mb-6">
                        AI CV Analyzer
                    </h1>
                    <p className="text-xl md:text-2xl text-blue-100 max-w-3xl mx-auto leading-relaxed">
                        Transform your hiring process with intelligent resume analysis.
                        Upload multiple CVs and get instant AI-powered matching scores.
                    </p>

                    {/* Stats */}
                    <div className="flex justify-center mt-12 space-x-8">
                        <div className="text-center">
                            <div className="text-3xl font-bold text-white">99%</div>
                            <div className="text-blue-200 text-sm">Accuracy</div>
                        </div>
                        <div className="text-center">
                            <div className="text-3xl font-bold text-white">100+</div>
                            <div className="text-blue-200 text-sm">CVs/Batch</div>
                        </div>
                        <div className="text-center">
                            <div className="text-3xl font-bold text-white">5s</div>
                            <div className="text-blue-200 text-sm">Per Analysis</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Header