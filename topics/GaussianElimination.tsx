import React, { useState, useMemo } from 'react';
import { TopicContent, Section } from '../components/TopicContent';
import { CodeBlock } from '../components/CodeBlock';
import { MatrixDisplay } from '../components/MatrixDisplay';
import { useLanguage } from '../contexts/LanguageContext';
import { StepNavigator } from '../components/StepNavigator';
import { CodeSimulator, SimulationStep } from '../components/CodeSimulator';

interface EliminationStep {
  matrix: number[][];
  description: string;
  pivotRow?: number;
  modifiedRow?: number;
  backSubRow?: number;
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

const GaussianElimination: React.FC = () => {
    const [matrixStr, setMatrixStr] = useState<string[][]>([
        ['2', '1', '-1', '8'],
        ['-3', '-1', '2', '-11'],
        ['-2', '1', '2', '-3'],
    ]);
    const [currentStep, setCurrentStep] = useState<number | null>(null);
    const [simulationStep, setSimulationStep] = useState<number | null>(null);
    const [ftcStep, setFtcStep] = useState<number | null>(null);
    const { t, lang } = useLanguage();

    const handleMatrixChange = (val: string, r: number, c: number) => {
        const newMatrix = matrixStr.map(row => [...row]);
        newMatrix[r][c] = val;
        setMatrixStr(newMatrix);
        setCurrentStep(null);
    };

    const { steps, solution, error, simulationSteps, gaussianCode } = useMemo(() => {
        const M = matrixStr.map(row => row.map(cell => parseFloat(cell)));
        const code = `// Forward Elimination
for pivot = 0 to n-2
  for row = pivot+1 to n-1
    factor = A[row][pivot] / A[pivot][pivot]
    for col = pivot to n
      A[row][col] -= factor * A[pivot][col]
    end
  end
end
// Back Substitution
x = [...]
for i = n-1 down to 0
  sum = 0
  for j = i+1 to n-1
    sum += A[i][j] * x[j]
  end
  x[i] = (A[i][n] - sum) / A[i][i]
end
return x`;

        if (M.some(r => r.some(isNaN))) {
            return { steps: [], solution: null, error: t('gaussian_error_invalid_input'), simulationSteps: [], gaussianCode: code };
        }
        
        const n = M.length;
        const allSteps: EliminationStep[] = [{ 
            matrix: M.map(r => [...r]), 
            description: t('gaussian_step_initial') 
        }];
        const simSteps: SimulationStep[] = [];
        const A = M.map(row => row.map(cell => cell));

        // Forward Elimination
        for (let i = 0; i < n; i++) {
            simSteps.push({ line: 2, variables: { pivot_row: i }, explanationKey: 'gaussian_sim_code_pivot_loop', explanationArgs: [i] });
            
            let maxEl = Math.abs(A[i][i]);
            let maxRow = i;
            for (let k = i + 1; k < n; k++) {
                if (Math.abs(A[k][i]) > maxEl) {
                    maxEl = Math.abs(A[k][i]);
                    maxRow = k;
                }
            }
            if (maxRow !== i) {
                [A[maxRow], A[i]] = [A[i], A[maxRow]];
                allSteps.push({ 
                    matrix: A.map(r => [...r]), 
                    description: t('gaussian_step_pivot', i + 1, maxRow + 1),
                    pivotRow: i,
                    modifiedRow: maxRow
                });
            }

            for (let k = i + 1; k < n; k++) {
                simSteps.push({ line: 3, variables: { pivot_row: i, row_below: k }, explanationKey: 'gaussian_sim_code_row_loop', explanationArgs: [k] });
                if(Math.abs(A[i][i]) < 1e-10) return { steps: allSteps, solution: null, error: t('gaussian_error_pivot', i + 1), simulationSteps: simSteps, gaussianCode: code };
                
                const factor = A[k][i] / A[i][i];
                simSteps.push({ line: 4, variables: { factor: formatNumberForDisplay(factor) }, explanationKey: 'gaussian_sim_code_factor', explanationArgs: [k, i, formatNumberForDisplay(factor)] });

                let desc = t('gaussian_step_elim_op', k + 1, formatNumberForDisplay(factor), i + 1) + '\n';
                desc += `${t('gaussian_step_elim_factor')} ${formatNumberForDisplay(A[k][i])} / ${formatNumberForDisplay(A[i][i])} = ${formatNumberForDisplay(factor)}\n`;
                
                for (let j = i; j < n + 1; j++) {
                    const oldVal = A[k][j];
                    A[k][j] -= factor * A[i][j];
                    desc += `  ${t('gaussian_step_elim_element', k + 1, j + 1)} ${formatNumberForDisplay(oldVal)} - (${formatNumberForDisplay(factor)}) * (${formatNumberForDisplay(A[i][j])}) = ${formatNumberForDisplay(A[k][j])}\n`;
                }
                simSteps.push({ line: 6, variables: { row_updated: k }, explanationKey: 'gaussian_sim_code_update_row', explanationArgs: [k] });
                allSteps.push({ matrix: A.map(r => [...r]), description: desc, pivotRow: i, modifiedRow: k });
            }
        }
        allSteps[allSteps.length - 1].description += '\n' + t('gaussian_step_elim_done');

        // Back Substitution
        const x = new Array(n).fill(0);
        for (let i = n - 1; i > -1; i--) {
            simSteps.push({ line: 12, variables: { i }, explanationKey: 'gaussian_sim_code_bs_loop', explanationArgs: [i] });
            let sum = 0;
            let sumDesc = [];
            for (let j = i + 1; j < n; j++) {
                sum += A[i][j] * x[j];
                sumDesc.push(`(${formatNumberForDisplay(A[i][j])} * ${formatNumberForDisplay(x[j])})`);
            }
            simSteps.push({ line: 13, variables: { i, sum: formatNumberForDisplay(sum) }, explanationKey: 'gaussian_sim_code_bs_sum' });

            if(Math.abs(A[i][i]) < 1e-10) return { steps: allSteps, solution: null, error: t('gaussian_error_backsub'), simulationSteps: simSteps, gaussianCode: code };
            x[i] = (A[i][n] - sum) / A[i][i];
            simSteps.push({ line: 16, variables: { 'x[i]': formatNumberForDisplay(x[i]) }, explanationKey: 'gaussian_sim_code_bs_solve', explanationArgs: [i] });

            
            const sumExpr = sum === 0 ? '' : (sum > 0 ? `- ${formatNumberForDisplay(sum)}` : `+ ${formatNumberForDisplay(Math.abs(sum))}`);
            const numeratorDisplay = (A[i][n] - sum);

            let desc = t('gaussian_step_bs_title', i + 1) + '\n';
            desc += `${t('gaussian_step_bs_1')} ${sumDesc.join(' + ') || '0'} = ${formatNumberForDisplay(sum)}\n`;
            desc += `${t('gaussian_step_bs_2')} ${formatNumberForDisplay(A[i][i])}x${i+1} ${sum < 0 ? `- ${formatNumberForDisplay(Math.abs(sum))}` : `+ ${formatNumberForDisplay(sum)}`} = ${formatNumberForDisplay(A[i][n])}\n`;
            desc += `${t('gaussian_step_bs_3', i + 1)} x${i+1} = (${formatNumberForDisplay(A[i][n])} ${sumExpr}) / ${formatNumberForDisplay(A[i][i])} = ${formatNumberForDisplay(x[i])}`;
            
            allSteps.push({ 
                matrix: A.map(r => [...r]), 
                description: desc,
                backSubRow: i
            });
        }
        
        simSteps.push({ line: 18, variables: { 'x': `[${x.map(v => formatNumberForDisplay(v, 2)).join(', ')}]` }, explanationKey: 'gaussian_sim_code_return' });

        return { steps: allSteps, solution: x, error: null, simulationSteps: simSteps, gaussianCode: code };
    }, [matrixStr, t]);
    
    const currentStepData = currentStep !== null ? steps[currentStep - 1] : null;

    const matlabCode = `
function x = gaussianElimination(A, b)
% A: coefficient matrix
% b: vector of constants

n = length(b);
Ab = [A, b]; % Augmented matrix

% Forward Elimination
for i = 1:n-1
    [~, max_row_idx] = max(abs(Ab(i:n, i)));
    max_row_idx = max_row_idx + i - 1; 
    if max_row_idx ~= i
        Ab([i, max_row_idx], :) = Ab([max_row_idx, i], :);
    end
    
    for j = i+1:n
        factor = Ab(j, i) / Ab(i, i);
        Ab(j, :) = Ab(j, :) - factor * Ab(i, :);
    end
end

% Back Substitution
x = zeros(n, 1);
for i = n:-1:1
    x(i) = (Ab(i, n+1) - Ab(i, i+1:n) * x(i+1:n)) / Ab(i, i);
end
end

% Example usage:
% A = [2 1 -1; -3 -1 2; -2 1 2];
% b = [8; -11; -3];
% solution = gaussianElimination(A, b);
% disp('Solution:');
% disp(solution);
  `;
  
    const renderDescriptionLines = (description: string) => {
        return description.split('\n').filter(Boolean).map((line, index) => {
            const trimmedLine = line.trim();
            const colonIndex = trimmedLine.indexOf(':');

            if (colonIndex > -1) {
                const label = trimmedLine.substring(0, colonIndex + 1);
                const formula = trimmedLine.substring(colonIndex + 1).trim();
                
                if (formula) {
                    if (lang === 'ar' && /[\u0600-\u06FF]/.test(label)) {
                         return (
                            <div key={index} className="my-2" dir="rtl">
                                <p>{label}</p>
                                <p dir="ltr" className="text-center p-1 bg-gray-200 dark:bg-gray-800 rounded-md my-1 font-mono">{formula}</p>
                            </div>
                        );
                    }
                    return (
                        <div key={index} className="flex justify-between items-center gap-4 flex-wrap" dir="ltr">
                            <span>{label}</span>
                            <code className="text-left flex-1" dir="ltr">{formula}</code>
                        </div>
                    );
                }
            }

            const isRtl = lang === 'ar' && /[\u0600-\u06FF]/.test(trimmedLine) && !/^[a-zA-Z0-9\[\]]/.test(trimmedLine);
            return (
                <p key={index} dir={isRtl ? 'rtl' : 'ltr'} className={`${isRtl ? 'text-right' : 'text-left'} my-1`}>
                    {trimmedLine}
                </p>
            );
        });
    };
    
    const ftcSteps = [
    {
      title: t('gaussian_ftc_step1_title'),
      description: t('gaussian_ftc_step1_desc'),
      formula: 'factor = aⱼᵢ / aᵢᵢ',
      code: 'factor = Ab(j, i) / Ab(i, i);'
    },
    {
      title: t('gaussian_ftc_step2_title'),
      description: t('gaussian_ftc_step2_desc'),
      formula: 'Row_j ← Row_j - factor × Row_i',
      code: 'Ab(j, :) = Ab(j, :) - factor * Ab(i, :);'
    },
    {
      title: t('gaussian_ftc_step3_title'),
      description: t('gaussian_ftc_step3_desc'),
      formula: 'Σ[j=i+1 to n] aᵢⱼxⱼ',
      code: 'Ab(i, i+1:n) * x(i+1:n)'
    },
    {
      title: t('gaussian_ftc_step4_title'),
      description: t('gaussian_ftc_step4_desc'),
      formula: 'xᵢ = (bᵢ - Σ) / aᵢᵢ',
      code: 'x(i) = (Ab(i, n+1) - sum) / Ab(i, i);'
    },
  ];
  const currentFtcStepData = ftcStep ? ftcSteps[ftcStep - 1] : null;

    return (
        <TopicContent title={t('gaussian-elimination')}>
            <Section title={t('section_theory_title')}>
                <p>{t('gaussian_theory_p1')}</p>
                <ol className="list-decimal ps-5 mt-2 space-y-1">
                    <li dangerouslySetInnerHTML={{ __html: t('gaussian_theory_li1') }} />
                    <li dangerouslySetInnerHTML={{ __html: t('gaussian_theory_li2') }} />
                </ol>
                <p className="mt-2">{t('gaussian_theory_p2')}</p>
            </Section>

            <Section title={t('section_matrix_properties_title')}>
                <p>{t('gaussian_props_p1')}</p>
                <h4 className="font-semibold mt-4 text-lg">{t('gaussian_props_cond_title')}</h4>
                <div dangerouslySetInnerHTML={{ __html: t('gaussian_props_cond_p1') }} />
                <h4 className="font-semibold mt-4 text-lg">{t('gaussian_props_sparse_title')}</h4>
                <p>{t('gaussian_props_sparse_p1')}</p>
            </Section>
            
            <Section title={t('section_simulation_title')}>
                <p className="text-center mb-2">{t('gaussian_sim_question')}</p>
                <div className="p-4 bg-gray-100 dark:bg-gray-700 rounded-md font-mono text-center my-4 text-lg" dir="ltr">
                    {matrixStr.map((row, rIdx) => (
                        <p key={rIdx}>
                            {row.slice(0, -1).map((cell, cIdx) => {
                                const val = parseFloat(cell);
                                if (Math.abs(val) < 1e-9) return null;

                                const absVal = Math.abs(val);
                                let sign = '';
                                
                                const firstNonZero = row.slice(0, -1).findIndex(c => Math.abs(parseFloat(c)) > 1e-9);

                                if (val > 0) {
                                    sign = cIdx > firstNonZero ? '+ ' : '';
                                } else {
                                    sign = '- ';
                                }
                                
                                return `${sign}${absVal}x${cIdx + 1} `;
                            }).join('')} = {row[row.length - 1]}
                        </p>
                    ))}
                </div>
                
                 <div className="mt-6 border-t pt-4">
                    <h3 className="text-xl font-semibold mb-2">{t('gaussian_sim_matrix_label')}</h3>
                    <div className="grid grid-cols-4 gap-2 mb-6 max-w-md mx-auto" dir="ltr">
                        {matrixStr.map((row, rIdx) => 
                            row.map((cell, cIdx) => (
                                <input key={`${rIdx}-${cIdx}`} type="text" value={cell} onChange={e => handleMatrixChange(e.target.value, rIdx, cIdx)} className="w-full p-2 text-center border rounded-md dark:bg-gray-700 dark:border-gray-600 focus:ring-primary focus:border-primary" />
                            ))
                        )}
                    </div>
                </div>
                
                {error && <div className="p-3 my-4 text-red-800 bg-red-100 dark:bg-red-900 dark:text-red-200 rounded-lg">{error}</div>}
                
                <div className="mt-6">
                    <h3 className="text-2xl font-bold mb-4 text-center">{t('section_detailed_steps_title')}</h3>
                    <StepNavigator 
                        currentStep={currentStep}
                        totalSteps={steps.length}
                        onStepChange={setCurrentStep}
                    />
                    
                    {currentStepData && (
                        <div className="mt-4 p-4 bg-amber-50 dark:bg-amber-900/40 rounded-lg border border-amber-300 dark:border-amber-700 transition-colors duration-300">
                             <div className="font-mono text-sm text-amber-900 dark:text-amber-200 space-y-1">
                                {renderDescriptionLines(currentStepData.description)}
                            </div>
                            <div className="overflow-x-auto mt-2">
                                <MatrixDisplay 
                                    matrix={currentStepData.matrix} 
                                    isAugmented={true} 
                                    highlightRows={[
                                        currentStepData.pivotRow, 
                                        currentStepData.modifiedRow,
                                        currentStepData.backSubRow
                                    ].filter(r => r !== undefined) as number[]}
                                />
                            </div>
                        </div>
                    )}
                </div>
            </Section>

            {solution && (
              <Section title={t('section_final_solution_title')}>
                  <div className="p-4 bg-green-50 dark:bg-green-900 rounded-lg text-center">
                    <h4 className="font-bold text-lg text-green-800 dark:text-green-200">{t('gaussian_solution_found')}</h4>
                    <div className="mt-2 font-mono text-xl space-y-2">
                        {solution.map((s, i) => <p key={i}>x{i+1} = {formatNumberForDisplay(s)}</p>)}
                    </div>
                  </div>
              </Section>
            )}

            {!error && steps.length > 1 && (
              <Section title={t('section_code_simulation_title')}>
                <p>{t('gaussian_code_sim_p1')}</p>
                 <div className="my-6">
                  <StepNavigator
                    currentStep={simulationStep === null ? null : simulationStep + 1}
                    totalSteps={simulationSteps.length}
                    onStepChange={(step) => setSimulationStep(step === null ? null : step - 1)}
                  />
                </div>
                <CodeSimulator
                  code={gaussianCode}
                  steps={simulationSteps}
                  currentStep={simulationStep}
                />
              </Section>
            )}
            
            <Section title={t('section_formulatocode_title')}>
                <p>{t('gaussian_ftc_p1')}</p>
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
                <p>{t('gaussian_matlab_p1')}</p>
                <CodeBlock code={matlabCode} language="matlab" />
            </Section>
        </TopicContent>
    );
};

export default GaussianElimination;