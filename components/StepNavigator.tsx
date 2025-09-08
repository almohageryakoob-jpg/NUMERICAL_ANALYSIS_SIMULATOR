import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';

interface StepNavigatorProps {
  currentStep: number | null;
  totalSteps: number;
  onStepChange: (step: number | null) => void;
}

export const StepNavigator: React.FC<StepNavigatorProps> = ({ currentStep, totalSteps, onStepChange }) => {
  const { t, dir } = useLanguage();

  const handlePrev = () => {
    if (currentStep === null) return;
    if (currentStep > 1) {
      onStepChange(currentStep - 1);
    }
  };

  const handleNext = () => {
    if (totalSteps === 0) return;
    if (currentStep === null) {
      onStepChange(1);
    } else if (currentStep < totalSteps) {
      onStepChange(currentStep + 1);
    }
  };
  
  const handleReset = () => {
    onStepChange(null);
  };
  
  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const step = parseInt(e.target.value, 10);
      onStepChange(step === 0 ? null : step);
  };
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      if (value === '') {
          return; // Allow clearing, but don't change step yet
      }
      const step = parseInt(value, 10);
      if (!isNaN(step) && step >= 1 && step <= totalSteps) {
          onStepChange(step);
      }
  };

  const handleInputBlur = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.value === '') {
          onStepChange(null);
      }
  }

  const stepValue = currentStep ?? 0;

  return (
    <div className="flex flex-col items-center gap-3 p-4 bg-gray-100 dark:bg-gray-700/50 rounded-lg">
        <div className="w-full flex items-center gap-4">
             <button onClick={handlePrev} disabled={currentStep === null || currentStep === 1} className="p-2 bg-gray-200 dark:bg-gray-600 rounded-md disabled:opacity-50 transition-transform active:scale-95">
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${dir === 'rtl' ? 'transform rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
             </button>
             <input
                type="range"
                min="0"
                max={totalSteps}
                value={stepValue}
                onChange={handleSliderChange}
                className="w-full h-2 bg-gray-300 dark:bg-gray-600 rounded-lg appearance-none cursor-pointer disabled:opacity-50"
                disabled={totalSteps === 0}
             />
             <button onClick={handleNext} disabled={currentStep === totalSteps || totalSteps === 0} className="p-2 bg-gray-200 dark:bg-gray-600 rounded-md disabled:opacity-50 transition-transform active:scale-95">
               <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${dir === 'rtl' ? 'transform rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                </svg>
             </button>
        </div>
        <div className="flex items-center gap-4">
             <div className="flex items-center gap-2 text-sm font-medium">
                <span>{t('step_label')}</span>
                <input 
                    type="number"
                    min="1"
                    max={totalSteps}
                    value={currentStep === null ? '' : currentStep}
                    onChange={handleInputChange}
                    onBlur={handleInputBlur}
                    className="w-16 p-1 text-center border rounded-md dark:bg-gray-800 dark:border-gray-600 focus:ring-primary focus:border-primary disabled:opacity-50"
                    placeholder="-"
                    disabled={totalSteps === 0}
                />
                <span className="text-gray-600 dark:text-gray-400">/ {totalSteps}</span>
            </div>
            <button onClick={handleReset} className="px-4 py-2 text-sm bg-red-500 text-white rounded-md transition-colors hover:bg-red-600">{t('bisection_sim_btn_reset')}</button>
        </div>
    </div>
  );
};