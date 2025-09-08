

import React, { useState, useMemo } from 'react';
import { TopicContent, Section } from '../components/TopicContent';
import { CodeBlock } from '../components/CodeBlock';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine, Brush, Scatter } from 'recharts';
import { useLanguage } from '../contexts/LanguageContext';
import { StepNavigator } from '../components/StepNavigator';
import { CodeSimulator, SimulationStep } from '../components/CodeSimulator';

interface IterationResult {
  n: number;
  x0: number;
  x1: number;
  fx0: number;
  fx1: number;
  x2: number;
  error: number;
}

const formatNumberForDisplay = (num: number, precision = 6): string => {
    if (num === null || num === undefined) return 'N/A';
    if (Math.abs(num) < 1e-9) return '0';
    
    const absNum = Math.abs(num);
    if (absNum >= 0.0001 && absNum < 1000000) {
        const result = parseFloat(num.toFixed(precision));
        return String(result);
    }
    return num.toExponential(4);
};

const SecantMethod: React.FC = () => {
  const [funcStr, setFuncStr] = useState('x**3 - x - 2');
  const [x0, setX0] = useState(1);
  const [x1, setX1] = useState(2);
  const [tolerance, setTolerance] = useState(0.001);
  const [maxIterations] = useState(20);
  const [currentStep, setCurrentStep] = useState<number | null>(null);
  const [simulationStep, setSimulationStep] = useState<number | null>(null);
  const [ftcStep, setFtcStep] = useState<number | null>(null);
  const { t } = useLanguage();
  
  const { iterations, error, root, f, simulationSteps, secantCode } = useMemo(() => {
    let f: (x: number) => number;
     try {
      const sanitizedFuncStr = funcStr.replace(/\^/g, '**');
      f = new Function('x', `
        with (Math) {
          try {
            return ${sanitizedFuncStr};
          } catch(e) {
            return NaN;
          }
        }
      `) as (x: number) => number;
      
      if (isNaN(f(1)) && isNaN(f(0))) {
         throw new Error("Invalid function execution");
      }
    } catch (e) {
      return { 
        iterations: [], 
        error: t('bisection_error_func'), 
        root: null, 
        f: () => NaN,
        simulationSteps: [],
        secantCode: ''
      };
    }

    let currentX0 = x0;
    let currentX1 = x1;

    if (isNaN(currentX0) || isNaN(currentX1) || isNaN(tolerance)) {
         return { iterations: [], error: t('secant_error_invalid_input'), root: null, f, simulationSteps: [], secantCode: '' };
    }

    const results: IterationResult[] = [];
    let n = 1;
    let currentError = Math.abs(currentX1 - currentX0);

    while (n <= maxIterations && currentError > tolerance) {
      const fx0 = f(currentX0);
      const fx1 = f(currentX1);
      
      if (isNaN(fx0) || isNaN(fx1)) {
        return { iterations: results, error: t('secant_error_nan'), root: null, f, simulationSteps: [], secantCode: '' };
      }

      if (Math.abs(fx1 - fx0) < 1e-15) {
        return { iterations: results, error: t('secant_error_div_zero'), root: currentX1, f, simulationSteps: [], secantCode: '' };
      }

      const x2 = currentX1 - fx1 * (currentX1 - currentX0) / (fx1 - fx0);
      currentError = Math.abs(x2 - currentX1);
      
      results.push({ n, x0: currentX0, x1: currentX1, fx0, fx1, x2, error: currentError });

      currentX0 = currentX1;
      currentX1 = x2;
      n++;
    }
    
    const code = `function secant(f, x0, x1, tol)
  while abs(x1 - x0) > tol
    fx0 = f(x0)
    fx1 = f(x1)
    x2 = x1 - fx1 * (x1 - x0) / (fx1 - fx0)
    x0 = x1
    x1 = x2
  end
  return x1
end`;

    const simSteps: SimulationStep[] = [];
    if (results.length > 0) {
      results.forEach(iter => {
        const { n, x0, x1, fx0, fx1, x2, error } = iter;
        const initialError = Math.abs(x1-x0);

        simSteps.push({
          line: 2,
          variables: { iteration: n, x0, x1, 'abs(x1-x0)': initialError, tolerance },
          explanationKey: 'secant_sim_code_loop_check',
          explanationArgs: [formatNumberForDisplay(initialError, 4), formatNumberForDisplay(tolerance, 4), initialError > tolerance ? t('bisection_sim_code_greater_than') : t('bisection_sim_code_less_than')]
        });
        
        if (initialError <= tolerance && n > 1) return;

        simSteps.push({
          line: 3,
          variables: { iteration: n, x0, fx0: formatNumberForDisplay(fx0) },
          explanationKey: 'secant_sim_code_fx'
        });
        simSteps.push({
          line: 4,
          variables: { iteration: n, x1, fx1: formatNumberForDisplay(fx1) },
          explanationKey: 'secant_sim_code_fx'
        });
        
        simSteps.push({
          line: 5,
          variables: { iteration: n, x0, x1, fx0: formatNumberForDisplay(fx0), fx1: formatNumberForDisplay(fx1), x2: formatNumberForDisplay(x2) },
          explanationKey: 'secant_sim_code_x2'
        });
        
        simSteps.push({
          line: 6,
          variables: { iteration: n, x0: x1 },
          explanationKey: 'secant_sim_code_update'
        });
        
        simSteps.push({
          line: 7,
          variables: { iteration: n, x1: x2 },
          explanationKey: 'secant_sim_code_update'
        });
      });
      
      if (currentX1 !== null) {
          simSteps.push({
              line: 9,
              variables: { root: formatNumberForDisplay(currentX1) },
              explanationKey: 'secant_sim_code_return'
          });
      }
    }

    return { iterations: results, error: null, root: currentX1, f, simulationSteps: simSteps, secantCode: code };
  }, [x0, x1, tolerance, maxIterations, funcStr, t]);
  
  const chartData = useMemo(() => {
      if (!f) return [];
      const allX = iterations.flatMap(i => [i.x0, i.x1, i.x2]).concat([x0, x1]);
      if (allX.some(isNaN)) return [];
      const minX = Math.min(...allX) - 1;
      const maxX = Math.max(...allX) + 1;
      const data = [];
      const step = (maxX - minX) / 200;
      for (let x = minX; x <= maxX; x += step) {
          const y = f(x);
          if (isFinite(y)) {
            data.push({x: x, y: y});
          }
      }
      return data;
  }, [iterations, x0, x1, f]);
  
  const iterationPoints = useMemo(() => {
    if (!f || isNaN(f(0.123))) return []; // Check if f is a valid function
    return iterations.map(it => ({
        x: it.x2,
        y: f(it.x2),
        n: it.n,
        error: it.error,
    }));
  }, [iterations, f]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
        const iterationPayload = payload.find(p => p.payload.n);
        const linePayload = payload.find(p => p.dataKey === 'y' && !p.payload.n);
        const displayValue = iterationPayload ? iterationPayload.payload.y : (linePayload ? linePayload.value : payload[0].value);

        return (
            <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm p-3 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg text-sm">
                <p className="font-bold mb-1">{`x ≈ ${Number(label).toFixed(4)}`}</p>
                <p className="text-primary-dark dark:text-primary-light">{`f(x) ≈ ${Number(displayValue).toFixed(4)}`}</p>
                
                {iterationPayload && (
                    <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                        <p className="text-amber-700 dark:text-amber-300 font-semibold">{t('step_label')} {iterationPayload.payload.n}</p>
                        <p className="font-mono text-xs">{`Error ≈ ${iterationPayload.payload.error.toExponential(2)}`}</p>
                    </div>
                )}
            </div>
        );
    }
    return null;
  };
  
  const currentIterationData = currentStep ? iterations[currentStep - 1] : null;

  const secantLineData = currentIterationData ? [
      {x: currentIterationData.x0, y: currentIterationData.fx0},
      {x: currentIterationData.x1, y: currentIterationData.fx1}
  ] : [];

  const matlabCode = `
function root = secant(f, x0, x1, tol, max_iter)
% f: a function handle
% x0, x1: initial guesses
% tol: tolerance
% max_iter: maximum number of iterations

for i = 1:max_iter
    fx0 = f(x0);
    fx1 = f(x1);
    
    if abs(fx1 - fx0) < 1e-15
        error('Division by zero possible.');
    end
    
    x_new = x1 - fx1 * (x1 - x0) / (fx1 - fx0);
    
    if abs(x_new - x1) < tol
        root = x_new;
        fprintf('Converged after %d iterations.\\n', i);
        return;
    end
    
    x0 = x1;
    x1 = x_new;
end

error('Secant method did not converge within %d iterations.', max_iter);
end

% Example usage:
% my_func = @(x) x^3 - x - 2;
% root = secant(my_func, 1, 2, 0.001, 20);
% disp(root);
  `;

  const ftcSteps = [
    {
      title: t('secant_ftc_step1_title'),
      description: t('secant_ftc_step1_desc'),
      formula: 'f(x₀), f(x₁)',
      code: `fx0 = f(x0);\nfx1 = f(x1);`
    },
    {
      title: t('secant_ftc_step2_title'),
      description: t('secant_ftc_step2_desc'),
      formula: 'x₂ = x₁ - f(x₁) * (x₁ - x₀) / (f(x₁) - f(x₀))',
      code: `x_new = x1 - fx1 * (x1 - x0) / (fx1 - fx0);`
    },
    {
      title: t('secant_ftc_step3_title'),
      description: t('secant_ftc_step3_desc'),
      formula: 'x₀ ← x₁,   x₁ ← x₂',
      code: `x0 = x1;\nx1 = x_new;`
    },
    {
      title: t('secant_ftc_step4_title'),
      description: t('secant_ftc_step4_desc'),
      formula: 'repeat until |x₁ - x₀| < ε',
      code: `for i = 1:max_iter\n    % ... loop body ...\nend`
    },
  ];
  const currentFtcStepData = ftcStep ? ftcSteps[ftcStep - 1] : null;

  return (
    <TopicContent title={t('secant-method')}>
      <Section title={t('section_theory_title')}>
        <p>{t('secant_theory_p1')}</p>
        <p>{t('secant_theory_p2')}</p>
        <p className="my-4 text-center text-lg font-mono bg-gray-100 dark:bg-gray-700 p-4 rounded-md" dir="ltr">
          x&#x208A;₊₁ = x&#x208A; - f(x&#x208A;) * (x&#x208A; - x&#x208A;₋₁) / (f(x&#x208A;) - f(x&#x208A;₋₁))
        </p>
      </Section>

      <Section title={t('section_simulation_title')}>
         <div className="mb-4">
          <label htmlFor="func_input" className="block text-sm font-medium">{t('secant_sim_func_label')}</label>
          <input 
            type="text" 
            id="func_input" 
            value={funcStr} 
            onChange={e => setFuncStr(e.target.value)} 
            className="mt-1 block w-full p-2 border rounded-md dark:bg-gray-700 dark:border-gray-600 focus:ring-primary focus:border-primary font-mono" 
            dir="ltr" 
            placeholder="e.g., x**3 - x - 2"
          />
          <p className="text-xs text-gray-500 mt-1" dir="ltr">
             {t('bisection_sim_func_hint')}
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium">{t('secant_sim_x0_label')}</label>
            <input type="number" value={x0} onChange={e => setX0(parseFloat(e.target.value))} className="mt-1 block w-full p-2 border rounded-md dark:bg-gray-700 dark:border-gray-600 focus:ring-primary focus:border-primary" />
          </div>
          <div>
            <label className="block text-sm font-medium">{t('secant_sim_x1_label')}</label>
            <input type="number" value={x1} onChange={e => setX1(parseFloat(e.target.value))} className="mt-1 block w-full p-2 border rounded-md dark:bg-gray-700 dark:border-gray-600 focus:ring-primary focus:border-primary" />
          </div>
          <div>
            <label className="block text-sm font-medium">{t('bisection_sim_tol_label')}</label>
            <input type="number" step="0.0001" value={tolerance} onChange={e => setTolerance(parseFloat(e.target.value))} className="mt-1 block w-full p-2 border rounded-md dark:bg-gray-700 dark:border-gray-600 focus:ring-primary focus:border-primary" />
          </div>
        </div>

        <div className="mt-6 p-4 border-t-2 border-dashed border-gray-200 dark:border-gray-700">
          <h3 className="text-xl font-semibold mb-2 text-center text-primary-dark dark:text-primary">{t('bisection_sim_question_title')}</h3>
          <div className="p-4 bg-gray-100 dark:bg-gray-700 rounded-md text-center">
            <p className="text-lg">
              {t('bisection_sim_question_p1')} <code className="font-mono" dir="ltr">f(x) = {funcStr}</code>
            </p>
            <p className="text-lg mt-1">
                {t('secant_sim_question_p2', x0, x1, tolerance)}
            </p>
          </div>
        </div>
        
        {error && <div className="p-4 my-4 text-red-800 bg-red-100 dark:bg-red-900 dark:text-red-200 rounded-lg">{error}</div>}

        {!error && iterations.length > 0 && (
        <div className="mt-6">
          <h3 className="text-2xl font-bold mb-4 text-center">{t('section_detailed_steps_title')}</h3>
          
          <div className="mb-6">
              <h4 className="font-bold mb-2">{t('secant_chart_title')}</h4>
              <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="x" type="number" domain={['dataMin', 'dataMax']} allowDataOverflow={true}/>
                      <YAxis />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                      <ReferenceLine y={0} stroke="#000" strokeWidth={2} />
                      <Line type="monotone" dataKey="y" stroke="#3b82f6" dot={false} name="f(x)" />
                      <Scatter data={iterationPoints} fill="#f59e0b" name={t('step_label')} />
                      {root !== null && !error && <ReferenceLine x={root} stroke="red" label={{ value: `Root ≈ ${root.toFixed(4)}`, position: 'top' }} />}
                      {currentIterationData && <Line data={secantLineData} dataKey="y" stroke="orange" strokeWidth={2} dot={{r: 5}} activeDot={{r: 7}} name="Secant Line" />}
                      <Brush dataKey="x" height={30} stroke="#3b82f6" />
                  </LineChart>
              </ResponsiveContainer>
          </div>

          <h4 className="font-bold mt-6 mb-2">{t('secant_table_title')}</h4>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-center">
              <thead className="bg-gray-200 dark:bg-gray-700">
                <tr>
                  {['n', 'xₙ₋₁', 'xₙ', t('secant_table_h4'), t('secant_table_h5')].map(h => <th key={h} className="p-2">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {iterations.map(it => (
                  <tr key={it.n} className={`border-b dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${currentStep === it.n ? 'bg-primary-light dark:bg-blue-800' : ''}`}>
                    <td className="p-2 font-mono">{it.n}</td>
                    <td className="p-2 font-mono">{it.x0.toFixed(4)}</td>
                    <td className="p-2 font-mono">{it.x1.toFixed(4)}</td>
                    <td className="p-2 font-mono">{it.x2.toFixed(4)}</td>
                    <td className="p-2 font-mono">{it.error.toExponential(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          <div className="mt-6">
              <h4 className="font-bold text-center text-lg mb-4">{t('bisection_sim_steps_title')}</h4>
              <StepNavigator 
                currentStep={currentStep}
                totalSteps={iterations.length}
                onStepChange={setCurrentStep}
              />
              {currentIterationData && (() => {
                  const { x0, x1, fx0, fx1, x2 } = currentIterationData;
                  const numerator = fx1 * (x1 - x0);
                  const denominator = fx1 - fx0;

                  const x_sub_expr = x0 < 0 
                    ? `${formatNumberForDisplay(x1)} + ${formatNumberForDisplay(Math.abs(x0))}`
                    : `${formatNumberForDisplay(x1)} - ${formatNumberForDisplay(x0)}`;
                  
                  const fx_sub_expr = fx0 < 0
                    ? `${formatNumberForDisplay(fx1)} + ${formatNumberForDisplay(Math.abs(fx0))}`
                    : `${formatNumberForDisplay(fx1)} - ${formatNumberForDisplay(fx0)}`;

                  const fractionVal = denominator !== 0 ? numerator / denominator : 0;
                  const final_x_expr = fractionVal < 0
                    ? `${formatNumberForDisplay(x1)} + ${formatNumberForDisplay(Math.abs(fractionVal))}`
                    : `${formatNumberForDisplay(x1)} - ${formatNumberForDisplay(fractionVal)}`;

                  return (
                    <div className="mt-4 p-4 bg-amber-50 dark:bg-amber-900/40 rounded-lg border border-amber-300 dark:border-amber-700 font-mono text-sm transition-colors duration-300" dir="rtl">
                        <p className="font-bold text-center text-base mb-2 text-amber-800 dark:text-amber-200">{t('secant_sim_step_calc_title', currentStep)}</p>
                        <p className="text-right">{t('secant_sim_step_calc_1')}</p>
                        <p dir="ltr" className="p-2 bg-gray-200 dark:bg-gray-800 rounded-md my-1 text-left">f(xₙ₋₁) = f({formatNumberForDisplay(x0)}) = {formatNumberForDisplay(fx0)}</p>
                        <p dir="ltr" className="p-2 bg-gray-200 dark:bg-gray-800 rounded-md my-1 text-left">f(xₙ) = f({formatNumberForDisplay(x1)}) = {formatNumberForDisplay(fx1)}</p>
                        
                        <p className="mt-2 text-right">{t('secant_sim_step_calc_2')}</p>
                        <p dir="ltr" className="p-2 bg-gray-200 dark:bg-gray-800 rounded-md my-1 text-left">Numerator = f(xₙ) * (xₙ - xₙ₋₁) = {formatNumberForDisplay(fx1)} * ({x_sub_expr}) = {formatNumberForDisplay(numerator)}</p>
                        <p dir="ltr" className="p-2 bg-gray-200 dark:bg-gray-800 rounded-md my-1 text-left">Denominator = f(xₙ) - f(xₙ₋₁) = {fx_sub_expr} = {formatNumberForDisplay(denominator)}</p>

                        <p className="mt-2 text-right">{t('secant_sim_step_calc_3')}</p>
                        <p dir="ltr" className="p-2 bg-gray-200 dark:bg-gray-800 rounded-md my-1 text-left">xₙ₊₁ = xₙ - (Numerator / Denominator)</p>
                        <p dir="ltr" className="p-2 bg-gray-200 dark:bg-gray-800 rounded-md my-1 text-left">xₙ₊₁ = {final_x_expr}</p>
                        <p dir="ltr" className="text-center font-bold text-primary-dark dark:text-primary text-lg">= {formatNumberForDisplay(x2)}</p>
                    </div>
                  );
              })()}
            </div>
          
          {root !== null && !error && (
            <div className="mt-6 p-4 bg-green-50 dark:bg-green-900 rounded-lg text-center">
              <h4 className="font-bold text-lg text-green-800 dark:text-green-200">{t('secant_solution_found')}</h4>
              <p className="mt-2 font-mono text-xl">{root.toFixed(6)}</p>
            </div>
          )}
        </div>
        )}

      </Section>
      
      {!error && iterations.length > 0 && (
        <Section title={t('section_code_simulation_title')}>
          <p>{t('secant_code_sim_p1')}</p>
          <div className="my-6">
            <StepNavigator
              currentStep={simulationStep === null ? null : simulationStep + 1}
              totalSteps={simulationSteps.length}
              onStepChange={(step) => setSimulationStep(step === null ? null : step - 1)}
            />
          </div>
          <CodeSimulator
            code={secantCode}
            steps={simulationSteps}
            currentStep={simulationStep}
          />
        </Section>
      )}

      <Section title={t('section_formulatocode_title')}>
        <p>{t('secant_ftc_p1')}</p>
        <div className="my-6">
          <StepNavigator
            currentStep={ftcStep}
            totalSteps={ftcSteps.length}
            onStepChange={setFtcStep}
          />
        </div>
        {currentFtcStepData && (
          <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg border dark:border-gray-700">
            <h4 className="text-lg font-semibold text-primary-dark dark:text-primary mb-3 text-center">{currentFtcStepData.title}</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
              <div className="text-center">
                <h5 className="font-semibold mb-2">الصيغة الرياضية</h5>
                <div className="p-3 bg-gray-100 dark:bg-gray-800 rounded-md font-mono text-lg" dir="ltr">
                  {currentFtcStepData.formula}
                </div>
              </div>
              <div className="text-center">
                <h5 className="font-semibold mb-2">كود MATLAB</h5>
                <CodeBlock code={currentFtcStepData.code} language="matlab" />
              </div>
            </div>
            <p className="mt-4 text-center text-text-light dark:text-gray-300">{currentFtcStepData.description}</p>
          </div>
        )}
      </Section>
      
      <Section title={t('section_matlab_code_title')}>
        <p>{t('secant_matlab_p1')}</p>
        <CodeBlock code={matlabCode} language="matlab" />
      </Section>
    </TopicContent>
  );
};

export default SecantMethod;