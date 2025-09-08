import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';

export interface SimulationStep {
  line: number;
  variables: Record<string, string | number>;
  explanationKey: string;
  explanationArgs?: (string | number)[];
}

interface CodeSimulatorProps {
  code: string;
  steps: SimulationStep[];
  currentStep: number | null; 
}

export const CodeSimulator: React.FC<CodeSimulatorProps> = ({ code, steps, currentStep }) => {
  const { t } = useLanguage();
  
  const currentStepData = currentStep !== null && steps[currentStep] ? steps[currentStep] : null;
  const lines = code.split('\n');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start" dir="ltr">
      {/* Code Viewer */}
      <div className="bg-gray-900 dark:bg-black rounded-lg font-mono text-sm text-white overflow-x-auto h-full max-h-[500px]">
        {lines.map((line, index) => {
          const isActive = currentStepData?.line === index + 1;
          return (
            <div
              key={index}
              className={`flex transition-colors duration-200 ${
                isActive ? 'bg-blue-900/60' : ''
              }`}
            >
              <div className={`flex-shrink-0 w-10 text-right pr-4 transition-colors ${isActive ? 'text-blue-300' : 'text-gray-500'}`}>
                <span className="select-none">{index + 1}</span>
              </div>
              <pre className={`flex-grow pr-2 ${isActive ? 'border-l-2 border-blue-400 pl-3' : 'border-l-2 border-transparent pl-3'}`}><code>{line || ' '}</code></pre>
            </div>
          );
        })}
      </div>
      
      {/* State and Explanation */}
      <div className="flex flex-col gap-6 bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 h-full max-h-[500px] overflow-y-auto">
        <div>
          <h4 className="font-bold text-lg mb-2 text-primary-dark dark:text-primary">{t('code_sim_state_title')}</h4>
          <div 
            key={currentStep} 
            className="p-3 bg-gray-100 dark:bg-gray-700 rounded-md font-mono text-sm min-h-[8rem] animate-state-update"
          >
            {currentStepData ? (
              <table className="w-full">
                <tbody>
                  {Object.entries(currentStepData.variables).map(([key, value]) => (
                    <tr key={key} className="border-b border-gray-200 dark:border-gray-600 last:border-b-0">
                      <td className="font-semibold p-1.5 text-text-light dark:text-gray-400">{key}</td>
                      <td className="p-1.5 text-text-main dark:text-gray-200">{value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-text-light dark:text-gray-400 font-sans">{t('code_sim_start_prompt')}</p>
            )}
          </div>
        </div>
        
        <div>
          <h4 className="font-bold text-lg mb-2 text-primary-dark dark:text-primary">{t('code_sim_explanation_title')}</h4>
          <div className="p-3 bg-amber-50 dark:bg-amber-900/40 rounded-md min-h-[8rem]">
            {currentStepData ? (
              <p className="text-amber-800 dark:text-amber-200" dir={t('lang_toggle') === 'English' ? 'rtl' : 'ltr'}>
                {t(currentStepData.explanationKey, ...(currentStepData.explanationArgs || []))}
              </p>
            ) : (
               <p className="text-text-light dark:text-gray-400" dir={t('lang_toggle') === 'English' ? 'rtl' : 'ltr'}>{t('code_sim_start_prompt_2')}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
