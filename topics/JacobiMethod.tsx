import React, { useState, useMemo } from 'react';
import { TopicContent, Section } from '../components/TopicContent';
import { CodeBlock } from '../components/CodeBlock';
import { MatrixDisplay } from '../components/MatrixDisplay';
import { useLanguage } from '../contexts/LanguageContext';
import { StepNavigator } from '../components/StepNavigator';
import { CodeSimulator, SimulationStep } from '../components/CodeSimulator';

interface JacobiIteration {
  k: number;
  x: number[];
  error: number | null;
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


const JacobiMethod: React.FC = () => {
    const [matrix, setMatrix] = useState<string[][]>([
        ['10', '-1', '2'],
        ['-1', '11', '-1'],
        ['2', '-1', '10'],
    ]);
    const [vector, setVector] = useState<string[]>(['6', '25', '-11']);
    const [initialGuess, setInitialGuess] = useState<string[]>(['0', '0', '0']);
    const [tolerance] = useState(0.0001);
    const [maxIterations] = useState(50);
    const [currentStep, setCurrentStep] = useState<number | null>(null);
    const [simulationStep, setSimulationStep] = useState<number | null>(null);
    const [ftcStep, setFtcStep] = useState<number | null>(null);
    const { t } = useLanguage();

    const handleMatrixChange = (val: string, r: number, c: number) => {
        const newMatrix = matrix.map(row => [...row]);
        newMatrix[r][c] = val;
        setMatrix(newMatrix);
        setCurrentStep(null);
    };

    const handleVectorChange = (val: string, i: number) => {
        const newVector = [...vector];
        newVector[i] = val;
        setVector(newVector);
        setCurrentStep(null);
    };
    
    const { iterations, solution, error, warning, parsedInput, simulationSteps, jacobiCode } = useMemo(() => {
        const A = matrix.map(row => row.map(cell => parseFloat(cell)));
        const b = vector.map(val => parseFloat(val));
        const x0 = initialGuess.map(val => parseFloat(val));
        
        const code = `function jacobi(A, b, x_old, tol)
  for k = 1 to max_iter
    x_new = [0, 0, ...]
    for i = 0 to n-1
      sum = 0
      for j = 0 to n-1
        if i != j
          sum += A[i][j] * x_old[j]
        end
      end
      x_new[i] = (b[i] - sum) / A[i][i]
    end
    if norm(x_new - x_old) < tol
      return x_new
    end
    x_old = x_new
  end
end`;

        if (A.some(r => r.some(isNaN)) || b.some(isNaN) || x0.some(isNaN)) {
            return { iterations: [], solution: null, error: t('jacobi_error_invalid_input'), warning: null, parsedInput: null, simulationSteps: [], jacobiCode: code };
        }
        
        const n = A.length;
        let isDiagonallyDominant = true;
        for (let i = 0; i < n; i++) {
            let sum = 0;
            for (let j = 0; j < n; j++) {
                if (i !== j) sum += Math.abs(A[i][j]);
            }
            if (Math.abs(A[i][i]) < sum) {
                isDiagonallyDominant = false;
                break;
            }
        }
        
        const results: JacobiIteration[] = [{ k: 0, x: x0, error: null }];
        const simSteps: SimulationStep[] = [];
        let x = [...x0];
        
        for (let k = 0; k < maxIterations; k++) {
            const x_old = [...x];
            let err = 0;

            simSteps.push({ line: 2, variables: { k: k + 1 }, explanationKey: 'jacobi_sim_code_iter_start', explanationArgs: [k + 1] });
            simSteps.push({ line: 3, variables: { k: k + 1, 'x_new': '[-]' }, explanationKey: 'jacobi_sim_code_calc_start' });
            
            for (let i = 0; i < n; i++) {
                let sigma = 0;
                simSteps.push({ line: 5, variables: { i, sum: 0 }, explanationKey: 'jacobi_sim_code_calc_sum' });
                for (let j = 0; j < n; j++) {
                    if (i !== j) {
                        sigma += A[i][j] * x_old[j];
                    }
                }
                simSteps.push({ line: 8, variables: { i, sum: formatNumberForDisplay(sigma) }, explanationKey: 'jacobi_sim_code_calc_sum' });

                x[i] = (b[i] - sigma) / A[i][i];
                simSteps.push({ line: 11, variables: { i, 'x_new[i]': formatNumberForDisplay(x[i]) }, explanationKey: 'jacobi_sim_code_calc_x' });
            }

            for(let i=0; i<n; i++){
                err = Math.max(err, Math.abs(x[i] - x_old[i]));
            }
            
            results.push({ k: k + 1, x: [...x], error: err });
            
            simSteps.push({ line: 13, variables: { k: k + 1, error: formatNumberForDisplay(err), tolerance: formatNumberForDisplay(tolerance) }, explanationKey: 'jacobi_sim_code_check_conv' });
            if (err < tolerance) {
                simSteps.push({ line: 14, variables: { 'x_final': `[${x.map(v => formatNumberForDisplay(v, 2)).join(', ')}]` }, explanationKey: 'jacobi_sim_code_converged' });
                return { 
                    iterations: results, 
                    solution: x, 
                    error: null, 
                    warning: !isDiagonallyDominant ? t('jacobi_warning_dominant_converged') : null,
                    parsedInput: { A, b },
                    simulationSteps: simSteps,
                    jacobiCode: code
                };
            }
            simSteps.push({ line: 16, variables: { k: k + 1, 'x_old': `[${x.map(v => formatNumberForDisplay(v, 2)).join(', ')}]` }, explanationKey: 'jacobi_sim_code_update_x' });
        }
        
        return { 
            iterations: results, 
            solution: null, 
            error: t('jacobi_error_converge', maxIterations), 
            warning: !isDiagonallyDominant ? t('jacobi_warning_dominant_diverged') : null,
            parsedInput: { A, b },
            simulationSteps: simSteps,
            jacobiCode: code
        };
    }, [matrix, vector, initialGuess, tolerance, maxIterations, t]);
    
    const currentIterationData = (currentStep && iterations[currentStep]) ? iterations[currentStep] : null;
    const prevIterationData = (currentStep && iterations[currentStep - 1]) ? iterations[currentStep - 1] : null;

    const matlabCode = `
function x = jacobi(A, b, x0, tol, max_iter)
% A: coefficient matrix
% b: vector of constants
% x0: initial guess vector
% tol: tolerance
% max_iter: maximum number of iterations

n = length(b);
x = x0;
D = diag(diag(A));
L_plus_U = A - D;

for k = 1:max_iter
    x_old = x;
    x = D \\ (b - L_plus_U * x_old);
    
    if norm(x - x_old, inf) < tol
        fprintf('Converged after %d iterations.\\n', k);
        return;
    end
end

warning('Jacobi method did not converge within %d iterations.', max_iter);
end

% Example usage:
% A = [10 -1 2; -1 11 -1; 2 -1 10];
% b = [6; 25; -11];
% x0 = [0; 0; 0];
% tol = 1e-4;
% max_iter = 50;
% solution = jacobi(A, b, x0, tol, max_iter);
% disp('Solution:');
% disp(solution);
`;

 const ftcSteps = [
    {
      title: t('jacobi_ftc_step1_title'),
      description: t('jacobi_ftc_step1_desc'),
      formula: 'σᵢ = Σ(j≠i) aᵢⱼ * xⱼ',
      code: `sigma = 0;\nfor j = 1:n\n    if i ~= j\n        sigma = sigma + A(i,j) * x_old(j);\n    end\nend`
    },
    {
      title: t('jacobi_ftc_step2_title'),
      description: t('jacobi_ftc_step2_desc'),
      formula: 'xᵢ⁽ᵏ⁺¹⁾ = (bᵢ - σᵢ) / aᵢᵢ',
      code: 'x_new(i) = (b(i) - sigma) / A(i,i);'
    },
    {
      title: t('jacobi_ftc_step3_title'),
      description: t('jacobi_ftc_step3_desc'),
      formula: 'Repeat for all i, for k=1,2,...',
      code: `for k = 1:max_iter\n    % ... Save x_old ...\n    for i = 1:n\n        % ... Step 1 & 2 ...\n    end\n    % ... Check convergence ...\nend`
    },
  ];
  const currentFtcStepData = ftcStep ? ftcSteps[ftcStep - 1] : null;

    return (
        <TopicContent title={t('jacobi-method')}>
            <Section title={t('section_theory_title')}>
                <p>{t('jacobi_theory_p1')}</p>
                <p>{t('jacobi_theory_p2')}</p>
                <p className="my-4 text-center text-lg font-mono bg-gray-100 dark:bg-gray-700 p-4 rounded-md" dir="ltr">
                    xᵢ⁽ᵏ⁺¹⁾ = (1/aᵢᵢ) * [ bᵢ - Σ(j≠i) aᵢⱼ * xⱼ⁽ᵏ⁾ ]
                </p>
                <p>{t('jacobi_theory_p3')}</p>
            </Section>

            <Section title={t('section_matrix_properties_title')}>
                <p>{t('jacobi_props_p1')}</p>
                <h4 className="font-semibold mt-4 text-lg">{t('jacobi_props_dom_title')}</h4>
                <div dangerouslySetInnerHTML={{ __html: t('jacobi_props_dom_p1') }} />
                <h4 className="font-semibold mt-4 text-lg">{t('jacobi_props_sym_title')}</h4>
                <p>{t('jacobi_props_sym_p1')}</p>
                <h4 className="font-semibold mt-4 text-lg">{t('jacobi_props_sparse_title')}</h4>
                <p>{t('jacobi_props_sparse_p1')}</p>
            </Section>

            <Section title={t('section_simulation_title')}>
                <p className="text-center mb-2">{t('jacobi_sim_question')}</p>
                <div className="p-4 bg-gray-100 dark:bg-gray-700 rounded-md font-mono text-center my-4 text-lg" dir="ltr">
                    {matrix.map((row, rIdx) => (
                        <p key={rIdx}>
                            {row.map((cell, cIdx) => {
                                const val = parseFloat(cell);
                                if (Math.abs(val) < 1e-9) return null;

                                const absVal = Math.abs(val);
                                const firstNonZero = row.findIndex(c => Math.abs(parseFloat(c)) > 1e-9);
                                let sign = '';
                                
                                if (val > 0) {
                                    sign = cIdx > firstNonZero ? '+ ' : '';
                                } else {
                                    sign = '- ';
                                }
                                
                                return `${sign}${absVal}x${cIdx+1} `;
                            }).join('')} = {vector[rIdx]}
                        </p>
                    ))}
                </div>
                 <p className="text-center">
                    {t('jacobi_sim_initial_guess')} <code dir="ltr" className="font-mono">x(0) = [{initialGuess.join(', ')}]</code>
                </p>

                <div className="mt-6 border-t pt-4">
                    <h3 className="text-xl font-semibold mb-2">{t('jacobi_sim_input_title')}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div>
                            <label className="block font-medium mb-2">{t('jacobi_sim_matrix_a_label')}</label>
                            <div className="grid grid-cols-3 gap-2" dir="ltr">
                                {matrix.map((row, rIdx) => 
                                    row.map((cell, cIdx) => (
                                        <input key={`${rIdx}-${cIdx}`} type="text" value={cell} onChange={e => handleMatrixChange(e.target.value, rIdx, cIdx)} className="w-full p-2 text-center border rounded-md dark:bg-gray-700 dark:border-gray-600 focus:ring-primary focus:border-primary" />
                                    ))
                                )}
                            </div>
                        </div>
                        <div>
                            <label className="block font-medium mb-2">{t('jacobi_sim_vector_b_label')}</label>
                            <div className="grid grid-cols-1 gap-2" dir="ltr">
                               {vector.map((val, idx) => (
                                   <input key={idx} type="text" value={val} onChange={e => handleVectorChange(e.target.value, idx)} className="w-full p-2 text-center border rounded-md dark:bg-gray-700 dark:border-gray-600 focus:ring-primary focus:border-primary" />
                               ))}
                            </div>
                        </div>
                    </div>
                     <div className="mt-4">
                        <label className="block font-medium mb-2">{t('jacobi_sim_initial_guess_label')}</label>
                        <div className="grid grid-cols-3 gap-2 max-w-sm" dir="ltr">
                           {initialGuess.map((val, idx) => (
                               <input key={idx} type="text" value={val} onChange={e => {const newGuess = [...initialGuess]; newGuess[idx] = e.target.value; setInitialGuess(newGuess); setCurrentStep(null);}} className="w-full p-2 text-center border rounded-md dark:bg-gray-700 dark:border-gray-600 focus:ring-primary focus:border-primary" />
                           ))}
                        </div>
                    </div>
                </div>
            </Section>
            
            {(iterations.length > 1 || error) && (
            <Section title={t('section_detailed_steps_title')}>
                {warning && <div className="p-3 mb-4 text-yellow-800 bg-yellow-100 dark:bg-yellow-900 dark:text-yellow-200 rounded-lg">{warning}</div>}
                {error && <div className="p-3 mb-4 text-red-800 bg-red-100 dark:bg-red-900 dark:text-red-200 rounded-lg">{error}</div>}
                
                <h4 className="font-bold mt-4 mb-2">{t('jacobi_table_title')}</h4>
                <div className="overflow-x-auto max-h-96">
                  <table className="w-full text-sm text-center">
                    <thead className="bg-gray-200 dark:bg-gray-700 sticky top-0">
                      <tr>
                        <th className="p-2">k</th>
                        {iterations[0]?.x.map((_, i) => <th key={i} className="p-2">x{i+1}</th>)}
                        <th className="p-2">Error</th>
                      </tr>
                    </thead>
                    <tbody>
                      {iterations.map(it => (
                        <tr key={it.k} className={`border-b dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${currentStep === it.k ? 'bg-amber-100 dark:bg-amber-900/60 font-semibold' : ''}`}>
                          <td className="p-2 font-mono">{it.k}</td>
                          {it.x.map((val, i) => <td key={i} className="p-2 font-mono">{val.toFixed(4)}</td>)}
                          <td className="p-2 font-mono">{it.error !== null ? it.error.toExponential(2) : '---'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                
                {iterations.length > 1 && (
                    <div className="mt-6">
                        <h4 className="font-bold text-center text-lg mb-4">{t('jacobi_sim_steps_title')}</h4>
                        <StepNavigator 
                            currentStep={currentStep}
                            totalSteps={iterations.length - 1}
                            onStepChange={setCurrentStep}
                        />

                        {currentStep !== null && iterations.length > 1 && (
                            <div className="mt-4 text-center">
                                <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                                    {t('iteration_progress_label', currentStep, iterations.length - 1)}
                                </span>
                                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5 mt-2 overflow-hidden">
                                    <div 
                                        className="bg-amber-500 h-2.5 rounded-full transition-all duration-300 ease-in-out" 
                                        style={{ width: `${(currentStep / (iterations.length - 1)) * 100}%` }}
                                    ></div>
                                </div>
                            </div>
                        )}

                        {currentIterationData && prevIterationData && parsedInput && (
                            <div className="mt-4 p-4 bg-amber-50 dark:bg-amber-900/40 rounded-lg border border-amber-300 dark:border-amber-700 font-mono text-sm transition-colors duration-300" dir="rtl">
                                <p className="font-bold text-center text-base mb-2 text-amber-800 dark:text-amber-200">{t('jacobi_sim_step_calc_title', currentStep)}</p>
                                {currentIterationData.x.map((_, i) => {
                                    const { A, b } = parsedInput;
                                    let sigma = 0;
                                    let sigmaStr: string[] = [];
                                    for(let j=0; j< A.length; j++) {
                                        if (i !== j) {
                                            sigma += A[i][j] * prevIterationData.x[j];
                                            sigmaStr.push(`(${formatNumberForDisplay(A[i][j])})*(${formatNumberForDisplay(prevIterationData.x[j])})`);
                                        }
                                    }
                                    const numerator = b[i] - sigma;
                                    const numeratorExpr = `${formatNumberForDisplay(b[i])} ${sigma === 0 ? '' : (sigma > 0 ? `- ${formatNumberForDisplay(sigma)}` : `+ ${formatNumberForDisplay(Math.abs(sigma))}`)}`;
                                    
                                    return (
                                        <div key={i} className="my-4 p-3 border-t border-amber-200 dark:border-amber-800">
                                            <p className='font-bold text-amber-900 dark:text-amber-100 text-center text-base'>{t('jacobi_sim_step_calc_x', i + 1, currentStep)}</p>
                                            <p dir="ltr" className="text-center my-2">x{i+1} = (1/{A[i][i]}) * [ bᵢ - Σ(j≠i) aᵢⱼ * xⱼ ]</p>
                                            
                                            <div className="flex justify-center items-start gap-4 flex-wrap my-4">
                                                <div>
                                                    <p className="text-center text-sm">Matrix A</p>
                                                    <MatrixDisplay matrix={A} highlightRows={[i]} />
                                                </div>
                                                <div>
                                                    <p className="text-center text-sm">Vector b</p>
                                                    <MatrixDisplay matrix={b.map(v => [v])} highlightRows={[i]} />
                                                </div>
                                                <div>
                                                    <p className="text-center text-sm">Vector x⁽{currentStep - 1}⁾</p>
                                                    <MatrixDisplay 
                                                        matrix={prevIterationData.x.map(v => [v])} 
                                                        highlightCells={
                                                            prevIterationData.x
                                                                .map((_, j) => (i !== j ? { row: j, col: 0 } : null))
                                                                .filter(Boolean) as { row: number, col: number }[]
                                                        } 
                                                    />
                                                </div>
                                            </div>

                                            <div className="text-right">
                                                <p>{t('jacobi_sim_step_calc_sum')}</p>
                                                <p dir="ltr" className="p-1 bg-gray-200 dark:bg-gray-800 rounded-md my-1 text-center">Σ = {sigmaStr.join(' + ')} = {formatNumberForDisplay(sigma)}</p>
                                                <p>{t('jacobi_sim_step_calc_num')}</p>
                                                <p dir="ltr" className="p-1 bg-gray-200 dark:bg-gray-800 rounded-md my-1 text-center">{numeratorExpr} = {formatNumberForDisplay(numerator)}</p>
                                                <p>{t('jacobi_sim_step_calc_den')}</p>
                                                <p dir="ltr" className="p-1 bg-gray-200 dark:bg-gray-800 rounded-md my-1 text-center">x{i+1}⁽{currentStep}⁾ = {formatNumberForDisplay(numerator)} / {formatNumberForDisplay(A[i][i])} = <span className="font-bold text-primary-dark dark:text-primary">{formatNumberForDisplay(currentIterationData.x[i])}</span></p>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        )}
                    </div>
                )}

                {solution && (
                  <div className="mt-6 p-4 bg-green-50 dark:bg-green-900 rounded-lg text-center">
                    <h4 className="font-bold text-lg text-green-800 dark:text-green-200">{t('jacobi_solution_found')}</h4>
                     <div className="mt-2 font-mono text-xl space-y-2">
                        {solution.map((s, i) => <p key={i}>x{i+1} ≈ {s.toFixed(6)}</p>)}
                    </div>
                  </div>
                )}
            </Section>
            )}
            
            {!error && iterations.length > 1 && (
              <Section title={t('section_code_simulation_title')}>
                <p>{t('jacobi_code_sim_p1')}</p>
                 <div className="my-6">
                  <StepNavigator
                    currentStep={simulationStep === null ? null : simulationStep + 1}
                    totalSteps={simulationSteps.length}
                    onStepChange={(step) => setSimulationStep(step === null ? null : step - 1)}
                  />
                </div>
                <CodeSimulator
                  code={jacobiCode}
                  steps={simulationSteps}
                  currentStep={simulationStep}
                />
              </Section>
            )}
            
            <Section title={t('section_formulatocode_title')}>
                <p>{t('jacobi_ftc_p1')}</p>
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
                <p>{t('jacobi_matlab_p1')}</p>
                <CodeBlock code={matlabCode} language="matlab" />
            </Section>
        </TopicContent>
    );
};

export default JacobiMethod;