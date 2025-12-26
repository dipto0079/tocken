import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { Web3Provider } from './contexts/Web3Context';
import Navbar from './components/Navbar';

// Page Imports
import Dashboard from './pages/Dashboard';
import TokenManagement from './pages/TokenManagement';
import Staking from './pages/Staking';
import TokenFactory from './pages/TokenFactory';

import './App.css';

/**
 * Main Application Component
 * Sets up the global providers for Web3 and Routing.
 */
function App() {
  return (
    // Provides Web3 state (account, contracts) to all child components
    <Web3Provider>
      {/* Enables client-side routing */}
      <Router>
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
          {/* Navigation bar visible on all pages */}
          <Navbar />
          
          {/* Main content area defined by the current route */}
          <main className="container mx-auto px-4 py-8">
            <Routes>
              {/* Home page showing overview */}
              <Route path="/" element={<Dashboard />} />
              
              {/* Page for managing existing tokens (transfer, info) */}
              <Route path="/token" element={<TokenManagement />} />
              
              {/* Page for staking tokens to earn rewards */}
              <Route path="/staking" element={<Staking />} />
              
              {/* Page for deploying new ERC20 tokens */}
              <Route path="/factory" element={<TokenFactory />} />
            </Routes>
          </main>

          {/* Global notification system for feedback (success/error messages) */}
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#363636',
                color: '#fff',
              },
              success: {
                duration: 3000,
                iconTheme: {
                  primary: '#10B981',
                  secondary: '#fff',
                },
              },
              error: {
                duration: 5000,
                iconTheme: {
                  primary: '#EF4444',
                  secondary: '#fff',
                },
              },
            }}
          />
        </div>
      </Router>
    </Web3Provider>
  );
}

export default App;

