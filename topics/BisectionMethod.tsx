import React, { useState, useMemo } from 'react';
import { TopicContent, Section } from '../components/TopicContent';
import { CodeBlock } from '../components/CodeBlock';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine, Brush, Scatter } from 'recharts';
import { useLanguage } from '../contexts/LanguageContext';
import { StepNavigator } from '../components/StepNavigator';
import { CodeSimulator, SimulationStep } from '../components/CodeSimulator';

interface IterationResult {
  n: number;
  a: number;
  b: number;
  c: number;
  fa: number;
  fb: number;
  fc: number;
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

const BisectionMethod: React.FC = () => {
  const [funcStr, setFuncStr] = useState('x**3 - x - 2');
  const [a, setA] = useState(1);
  const [b, setB] = useState(2);
  const [tolerance, setTolerance] = useState(0.001);
  const [maxIterations] = useState(20);
  const [currentStep, setCurrentStep] = useState<number | null>(null);
  const [simulationStep, setSimulationStep] = useState<number | null>(null);
  const [ftcStep, setFtcStep] = useState<number | null>(null);
  const { t } = useLanguage();

  const { iterations, error, root, f, simulationSteps, bisectionCode } = useMemo(() => {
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
        bisectionCode: ''
      };
    }
    
    let currentA = a;
    let currentB = b;
    let fa = f(currentA);
    let fb = f(currentB);

    if (isNaN(fa) || isNaN(fb)) {
         return { iterations: [], error: t('bisection_error_nan'), root: null, f, simulationSteps: [], bisectionCode: '' };
    }

    if (fa * fb >= 0) {
      return { iterations: [], error: t('bisection_error_sign'), root: null, f, simulationSteps: [], bisectionCode: '' };
    }

    const results: IterationResult[] = [];
    let n = 1;
    let currentError = Math.abs(currentB - currentA);
    let c = (currentA + currentB) / 2;

    while (n <= maxIterations && currentError > tolerance) {
      c = (currentA + currentB) / 2;
      const fc = f(c);
      if (isNaN(fc)) {
        return { iterations: results, error: t('bisection_error_calc', c), root: null, f, simulationSteps: [], bisectionCode: '' };
      }
      
      results.push({
        n,
        a: currentA,
        b: currentB,
        c,
        fa,
        fb,
        fc,
        error: currentError,
      });

      if (fc === 0) break;

      if (fa * fc < 0) {
        currentB = c;
        fb = fc;
      } else {
        currentA = c;
        fa = fc;
      }
      
      currentError = Math.abs(currentB - currentA);
      n++;
    }

    if (results.length > 0) {
      c = results[results.length - 1].c;
    }
    
    const code = `function bisection(f, a, b, tol)
  while abs(b - a) > tol
    c = (a + b) / 2
    if f(a) * f(c) < 0
      b = c
    else
      a = c
    end
  end
  return (a + b) / 2
end`;

    const simSteps: SimulationStep[] = [];
    if (results.length > 0) {
      results.forEach((iter) => {
        const { n, a, b, c, fa, fc, error } = iter;

        simSteps.push({
          line: 2,
          variables: { iteration: n, a, b, 'abs(b-a)': error, tolerance },
          explanationKey: 'bisection_sim_code_loop_check',
          explanationArgs: [formatNumberForDisplay(error, 4), formatNumberForDisplay(tolerance, 4), error > tolerance ? t('bisection_sim_code_greater_than') : t('bisection_sim_code_less_than')]
        });

        if (error <= tolerance && n > 1) return;

        simSteps.push({
          line: 3,
          variables: { iteration: n, a, b, c },
          explanationKey: 'bisection_sim_code_midpoint',
          explanationArgs: [formatNumberForDisplay(a), formatNumberForDisplay(b), formatNumberForDisplay(c)]
        });

        const product = fa * fc;
        simSteps.push({
          line: 4,
          variables: { iteration: n, 'f(a)': formatNumberForDisplay(fa), 'f(c)': formatNumberForDisplay(fc), product: formatNumberForDisplay(product) },
          explanationKey: 'bisection_sim_code_sign_check',
          explanationArgs: [product < 0 ? 'negative' : 'positive']
        });

        if (product < 0) {
          simSteps.push({
            line: 5,
            variables: { iteration: n, b: c },
            explanationKey: 'bisection_sim_code_update_b',
            explanationArgs: [formatNumberForDisplay(c)]
          });
        } else {
          simSteps.push({
            line: 7,
            variables: { iteration: n, a: c },
            explanationKey: 'bisection_sim_code_update_a',
            explanationArgs: [formatNumberForDisplay(c)]
          });
        }
      });

      if (c !== null) {
          simSteps.push({
              line: 10,
              variables: { root: formatNumberForDisplay(c) },
              explanationKey: 'bisection_sim_code_return'
          });
      }
    }

    return { iterations: results, error: null, root: c, f, simulationSteps: simSteps, bisectionCode: code };
  }, [a, b, tolerance, maxIterations, funcStr, t]);
  
  const chartData = useMemo(() => {
      if (isNaN(a) || isNaN(b) || !f) return [];
      const data = [];
      const range = Math.abs(b - a);
      const step = range > 0 ? range / 100 : 0.1;
      const start = Math.min(a,b) - 0.5;
      const end = Math.max(a,b) + 0.5;
      for (let x = start; x <= end; x += step) {
          const y = f(x);
          if (isFinite(y)) {
            data.push({x: x, y: y});
          }
      }
      return data;
  }, [a, b, f]);
  
  const iterationPoints = useMemo(() => {
    return iterations.map(it => ({
        x: it.c,
        y: it.fc,
        n: it.n,
        error: it.error,
    }));
  }, [iterations]);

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

  const matlabCode = `
function root = bisection(f, a, b, tol)
% f: a function handle for the equation f(x) = 0
% a, b: the interval [a, b]
% tol: the tolerance

if f(a) * f(b) >= 0
    error('f(a) and f(b) must have different signs');
end

c = (a + b) / 2;
while abs(b - a) / 2 > tol
    if f(c) == 0
        break;
    elseif f(a) * f(c) < 0
        b = c;
    else
        a = c;
    end
    c = (a + b) / 2;
end
root = c;
end

% Example usage:
% my_func = @(x) x^3 - x - 2;
% root = bisection(my_func, 1, 2, 0.001);
% disp(root);
  `;
  
  const currentIterationData = currentStep ? iterations[currentStep - 1] : null;

  const ftcSteps = [
    {
      title: t('bisection_ftc_step1_title'),
      description: t('bisection_ftc_step1_desc'),
      formula: 'c = (a + b) / 2',
      code: 'c = (a + b) / 2;'
    },
    {
      title: t('bisection_ftc_step2_title'),
      description: t('bisection_ftc_step2_desc'),
      formula: 'if f(a)⋅f(c) < 0 then b ← c else a ← c',
      code: `if f(a) * f(c) < 0\n    b = c;\nelse\n    a = c;\nend`
    },
    {
      title: t('bisection_ftc_step3_title'),
      description: t('bisection_ftc_step3_desc'),
      formula: 'repeat until |b-a|/2 < ε',
      code: `while abs(b-a)/2 > tol\n    % ... loop body ...\nend`
    },
  ];
  const currentFtcStepData = ftcStep ? ftcSteps[ftcStep - 1] : null;

  return (
    <TopicContent title={t('bisection-method')}>
      <Section title={t('section_theory_title')}>
        <p>{t('bisection_theory_p1')}</p>
        <p>{t('bisection_theory_p2')}</p>
      </Section>

      <Section title={t('section_simulation_title')}>
        <div className="mb-4">
          <label htmlFor="func_input" className="block text-sm font-medium">{t('bisection_sim_func_label')}</label>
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
            <label className="block text-sm font-medium">{t('bisection_sim_a_label')}</label>
            <input type="number" value={a} onChange={e => setA(parseFloat(e.target.value))} className="mt-1 block w-full p-2 border rounded-md dark:bg-gray-700 dark:border-gray-600 focus:ring-primary focus:border-primary" />
          </div>
          <div>
            <label className="block text-sm font-medium">{t('bisection_sim_b_label')}</label>
            <input type="number" value={b} onChange={e => setB(parseFloat(e.target.value))} className="mt-1 block w-full p-2 border rounded-md dark:bg-gray-700 dark:border-gray-600 focus:ring-primary focus:border-primary" />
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
              {t('bisection_sim_question_p2', a, b, tolerance)}
            </p>
          </div>
        </div>
        
        {error && <div className="p-4 my-4 text-red-800 bg-red-100 dark:bg-red-900 dark:text-red-200 rounded-lg">{error}</div>}
        
        {!error && iterations.length > 0 && (
        <div className="mt-6">
          <h3 className="text-2xl font-bold mb-4 text-center">{t('section_detailed_steps_title')}</h3>
          
          <div className="mb-6">
              <h4 className="font-bold mb-2">{t('bisection_chart_title')}</h4>
              <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="x" type="number" domain={['dataMin', 'dataMax']} allowDataOverflow={true}/>
                      <YAxis />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                      <ReferenceLine y={0} stroke="#000" strokeWidth={2} />
                      {currentIterationData && <ReferenceLine x={currentIterationData.a} stroke="green" label={{value: `a=${currentIterationData.a.toFixed(2)}`, position:'top'}} />}
                      {currentIterationData && <ReferenceLine x={currentIterationData.b} stroke="purple" label={{value: `b=${currentIterationData.b.toFixed(2)}`, position:'top'}} />}
                      {currentIterationData && <ReferenceLine x={currentIterationData.c} stroke="orange" label={{value: `c=${currentIterationData.c.toFixed(2)}`, position:'insideTop'}} />}
                      <Line type="monotone" dataKey="y" stroke="#3b82f6" dot={false} name="f(x)" />
                      <Scatter data={iterationPoints} fill="#f59e0b" name={t('step_label')} />
                      {root !== null && !error && <ReferenceLine x={root} stroke="red" label={{ value: `Root ≈ ${root.toFixed(4)}`, position: 'top' }} />}
                      <Brush dataKey="x" height={30} stroke="#3b82f6" />
                  </LineChart>
              </ResponsiveContainer>
          </div>

          <h4 className="font-bold mt-6 mb-2">{t('bisection_table_title')}</h4>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-center">
              <thead className="bg-gray-200 dark:bg-gray-700">
                <tr>
                  {['n', 'a', 'b', 'c', 'f(a)', 'f(b)', 'f(c)', 'Error'].map(h => <th key={h} className="p-2">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {iterations.map(it => (
                  <tr key={it.n} className={`border-b dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${currentStep === it.n ? 'bg-primary-light dark:bg-blue-800' : ''}`}>
                    <td className="p-2 font-mono">{it.n}</td>
                    <td className="p-2 font-mono">{it.a.toFixed(4)}</td>
                    <td className="p-2 font-mono">{it.b.toFixed(4)}</td>
                    <td className="p-2 font-mono">{it.c.toFixed(4)}</td>
                    <td className="p-2 font-mono">{it.fa.toExponential(2)}</td>
                    <td className="p-2 font-mono">{it.fb.toExponential(2)}</td>
                    <td className="p-2 font-mono">{it.fc.toExponential(2)}</td>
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
              {currentIterationData && (
                  <div className="mt-4 p-4 bg-amber-50 dark:bg-amber-900/40 rounded-lg border border-amber-300 dark:border-amber-700 font-mono text-sm transition-colors duration-300" dir="rtl">
                      <p className="font-bold text-center text-base mb-2 text-amber-800 dark:text-amber-200">{t('bisection_sim_step_calc_title', currentStep)}</p>
                      <p className="text-right">{t('bisection_sim_step_calc_2')}</p>
                      <p dir="ltr" className="p-2 bg-gray-200 dark:bg-gray-800 rounded-md my-1 text-left">c = (a + b) / 2 = ({formatNumberForDisplay(currentIterationData.a)} + {formatNumberForDisplay(currentIterationData.b)}) / 2 = {formatNumberForDisplay(currentIterationData.c)}</p>
                      <p className="mt-2 text-right">{t('bisection_sim_step_calc_1')}</p>
                      <p dir="ltr" className="p-2 bg-gray-200 dark:bg-gray-800 rounded-md my-1 text-left">f(a) = f({formatNumberForDisplay(currentIterationData.a)}) = {formatNumberForDisplay(currentIterationData.fa)}</p>
                      <p dir="ltr" className="p-2 bg-gray-200 dark:bg-gray-800 rounded-md my-1 text-left">f(c) = f({formatNumberForDisplay(currentIterationData.c)}) = {formatNumberForDisplay(currentIterationData.fc)}</p>
                      <p className="mt-2 text-right">{t('bisection_sim_step_calc_3')}</p>
                      <p dir="ltr" className="p-2 bg-gray-200 dark:bg-gray-800 rounded-md my-1 text-left">f(a) * f(c) = {formatNumberForDisplay(currentIterationData.fa)} * {formatNumberForDisplay(currentIterationData.fc)} = {formatNumberForDisplay(currentIterationData.fa * currentIterationData.fc)}</p>
                      <p className="mt-2 font-sans text-base text-center p-2 bg-amber-100 dark:bg-amber-800 rounded-md">
                        {(currentIterationData.fa * currentIterationData.fc) < 0 ? t('bisection_sim_step_result_neg', formatNumberForDisplay(currentIterationData.a), formatNumberForDisplay(currentIterationData.c)) : t('bisection_sim_step_result_pos', formatNumberForDisplay(currentIterationData.c), formatNumberForDisplay(currentIterationData.b))}
                      </p>
                  </div>
              )}
            </div>
          
          {root !== null && !error && (
            <div className="mt-6 p-4 bg-green-50 dark:bg-green-900 rounded-lg text-center">
              <h4 className="font-bold text-lg text-green-800 dark:text-green-200">{t('bisection_solution_found')}</h4>
              <p className="mt-2 font-mono text-xl">{root.toFixed(6)}</p>
            </div>
          )}
        </div>
        )}
      </Section>
      
      {!error && iterations.length > 0 && (
        <Section title={t('section_code_simulation_title')}>
          <p>{t('bisection_code_sim_p1')}</p>
          <div className="my-6">
            <StepNavigator
              currentStep={simulationStep === null ? null : simulationStep + 1}
              totalSteps={simulationSteps.length}
              onStepChange={(step) => setSimulationStep(step === null ? null : step - 1)}
            />
          </div>
          <CodeSimulator
            code={bisectionCode}
            steps={simulationSteps}
            currentStep={simulationStep}
          />
        </Section>
      )}

      <Section title={t('section_formulatocode_title')}>
        <p>{t('bisection_ftc_p1')}</p>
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
        <p>{t('bisection_matlab_p1')}</p>
        <CodeBlock code={matlabCode} language="matlab" />
      </Section>
    </TopicContent>
  );
};

export default BisectionMethod;