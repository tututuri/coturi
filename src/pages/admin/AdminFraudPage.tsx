import React from 'react';
import { ShieldAlert, Activity, CheckCircle } from 'lucide-react';

export default function AdminFraudPage() {
  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">AI Fraud Detection</h1>
          <p className="text-text-secondary text-sm">Monitor suspicious transactions and bot activity.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark p-6 rounded-2xl">
            <div className="flex items-center gap-4 mb-4">
               <div className="w-12 h-12 bg-success/10 text-success rounded-xl flex items-center justify-center">
                  <CheckCircle className="w-6 h-6" />
               </div>
               <div>
                  <p className="text-xs text-text-muted">Safe Transactions</p>
                  <p className="text-2xl font-bold text-text-primary">98.5%</p>
               </div>
            </div>
         </div>
         
         <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark p-6 rounded-2xl">
            <div className="flex items-center gap-4 mb-4">
               <div className="w-12 h-12 bg-warning/10 text-warning rounded-xl flex items-center justify-center">
                  <Activity className="w-6 h-6" />
               </div>
               <div>
                  <p className="text-xs text-text-muted">Under Review</p>
                  <p className="text-2xl font-bold text-text-primary">12</p>
               </div>
            </div>
         </div>
         
         <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark p-6 rounded-2xl">
            <div className="flex items-center gap-4 mb-4">
               <div className="w-12 h-12 bg-error/10 text-error rounded-xl flex items-center justify-center">
                  <ShieldAlert className="w-6 h-6" />
               </div>
               <div>
                  <p className="text-xs text-text-muted">Blocked Attempts</p>
                  <p className="text-2xl font-bold text-text-primary">47</p>
               </div>
            </div>
         </div>
      </div>

      <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-border dark:border-border-dark flex items-center justify-between">
            <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
               <ShieldAlert className="w-5 h-5 text-warning"/> Flagged Transactions
            </h2>
        </div>
        <div className="p-8 text-center bg-background">
            <ShieldAlert className="w-12 h-12 text-border dark:text-border-dark mx-auto mb-4" />
            <p className="text-text-primary font-bold text-lg mb-2">No suspicious activity detected</p>
            <p className="text-text-muted text-sm">The AI system has not flagged any recent transactions for review. All clean!</p>
        </div>
      </div>
    </div>
  );
}
