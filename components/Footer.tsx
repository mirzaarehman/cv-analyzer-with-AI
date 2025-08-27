import { Brain } from 'lucide-react'
import React from 'react'

const Footer = () => {
  return (
    <footer className="bg-gray-900 text-white py-12 mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <div className="flex justify-center mb-4">
                <Brain className="w-8 h-8 text-blue-400" />
              </div>
              <h3 className="text-xl font-semibold mb-2">AI CV Analyzer</h3>
              <p className="text-gray-400 max-w-2xl mx-auto">
                Revolutionizing recruitment with artificial intelligence. 
                Make smarter hiring decisions with data-driven insights.
              </p>
              <div className="mt-8 pt-8 border-t border-gray-800 text-sm text-gray-500">
                © 2024 AI CV Analyzer. Powered by advanced machine learning algorithms.
              </div>
            </div>
          </div>
        </footer>
  )
}

export default Footer