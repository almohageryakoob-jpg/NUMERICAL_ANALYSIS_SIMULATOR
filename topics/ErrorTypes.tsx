import React, { useState, useMemo } from 'react';
import { TopicContent, Section } from '../components/TopicContent';
import { useLanguage } from '../contexts/LanguageContext';

const ErrorTypes: React.FC = () => {
  const [trueValue, setTrueValue] = useState('1.5708');
  const [approxValue, setApproxValue] = useState('1.5700');
  const { t } = useLanguage();

  const { absoluteError, relativeError } = useMemo(() => {
    const tv = parseFloat(trueValue);
    const av = parseFloat(approxValue);

    if (isNaN(tv) || isNaN(av)) {
      return { absoluteError: null, relativeError: null };
    }

    const absErr = Math.abs(tv - av);
    const relErr = tv !== 0 ? Math.abs((tv - av) / tv) : null;

    return {
      absoluteError: absErr.toExponential(4),
      relativeError: relErr !== null ? relErr.toExponential(4) : null,
    };
  }, [trueValue, approxValue]);

  return (
    <TopicContent title={t('error-types')}>
      <Section title={t('errorTypes_intro_title')}>
        <p>{t('errorTypes_intro_p1')}</p>
      </Section>

      <Section title={t('errorTypes_abs_title')}>
        <p>{t('errorTypes_abs_p1')}</p>
        <p className="my-4 text-center text-lg font-mono bg-gray-100 dark:bg-gray-700 p-4 rounded-md" dir="ltr">
         {t('errorTypes_abs_formula')}
        </p>
        <p>{t('errorTypes_abs_where')}</p>
        <ul className="list-disc ps-5 mt-2">
          <li><code className="font-bold">E_a</code> {t('errorTypes_abs_var1')}</li>
          <li><code className="font-bold">x</code> {t('errorTypes_abs_var2')}</li>
          <li><code className="font-bold">x'</code> {t('errorTypes_abs_var3')}</li>
        </ul>
      </Section>

      <Section title={t('errorTypes_rel_title')}>
        <p>{t('errorTypes_rel_p1')}</p>
        <p className="my-4 text-center text-lg font-mono bg-gray-100 dark:bg-gray-700 p-4 rounded-md" dir="ltr">
          {t('errorTypes_rel_formula')}
        </p>
        <p>{t('errorTypes_rel_note')} <code className="font-bold">x = 0</code>.</p>
      </Section>
      
      <Section title={t('section_simulation_title')}>
        <p>{t('errorTypes_sim_p1')}</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <div>
            <label htmlFor="trueValue" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              {t('errorTypes_sim_true_label')}
            </label>
            <input
              type="number"
              id="trueValue"
              value={trueValue}
              onChange={(e) => setTrueValue(e.target.value)}
              className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary"
            />
          </div>
          <div>
            <label htmlFor="approxValue" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              {t('errorTypes_sim_approx_label')}
            </label>
            <input
              type="number"
              id="approxValue"
              value={approxValue}
              onChange={(e) => setApproxValue(e.target.value)}
              className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary"
            />
          </div>
        </div>
        <div className="mt-6 p-4 bg-primary-light dark:bg-blue-900 rounded-lg">
          <h4 className="font-bold text-lg text-primary-dark dark:text-primary-light">{t('errorTypes_sim_results_title')}</h4>
          <p className="mt-2 font-mono text-text-main dark:text-gray-200">{t('errorTypes_sim_abs_result')} {absoluteError ?? t('errorTypes_sim_valid_input')}</p>
          <p className="mt-1 font-mono text-text-main dark:text-gray-200">{t('errorTypes_sim_rel_result')} {relativeError ?? t('errorTypes_sim_undefined')}</p>
        </div>
      </Section>

      <Section title={t('errorTypes_example_title')}>
        <p>{t('errorTypes_example_p1')}</p>
        <ul className="list-disc ps-5 mt-2 space-y-2">
          <li dangerouslySetInnerHTML={{ __html: t('errorTypes_example_li1') }} />
          <li dangerouslySetInnerHTML={{ __html: t('errorTypes_example_li2') }} />
        </ul>
        <p className="mt-2">{t('errorTypes_example_p2')}</p>
      </Section>
    </TopicContent>
  );
};

export default ErrorTypes;