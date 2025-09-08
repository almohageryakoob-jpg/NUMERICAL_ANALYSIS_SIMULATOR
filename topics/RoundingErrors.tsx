
import React, { useState, useMemo } from 'react';
import { TopicContent, Section } from '../components/TopicContent';
import { useLanguage } from '../contexts/LanguageContext';

const RoundingErrors: React.FC = () => {
  const [numberStr, setNumberStr] = useState('3.14159265');
  const [digits, setDigits] = useState(4);
  const { t } = useLanguage();

  const { rounded, truncated } = useMemo(() => {
    const num = parseFloat(numberStr);
    if (isNaN(num) || !Number.isInteger(digits) || digits < 0) {
      return { rounded: t('rounding_sim_invalid_input'), truncated: t('rounding_sim_invalid_input') };
    }
    const factor = Math.pow(10, digits);
    const roundedNum = Math.round(num * factor) / factor;
    
    const sign = num < 0 ? -1 : 1;
    const truncatedNum = (sign * Math.floor(Math.abs(num) * factor)) / factor;

    return {
      rounded: roundedNum.toFixed(digits),
      truncated: truncatedNum.toFixed(digits),
    };
  }, [numberStr, digits, t]);

  return (
    <TopicContent title={t('rounding-errors')}>
      <Section title={t('rounding_intro_title')}>
        <p>{t('rounding_intro_p1')}</p>
      </Section>

      <Section title={t('rounding_trunc_title')}>
        <p>{t('rounding_trunc_p1')}</p>
        <p>{t('rounding_trunc_p2')}</p>
        <p className="my-4 text-center text-lg font-mono bg-gray-100 dark:bg-gray-700 p-4 rounded-md" dir="ltr">
          sin(x) ≈ x - x³/3! + x⁵/5! - ...
        </p>
        <p>{t('rounding_trunc_p3')}</p>
      </Section>

      <Section title={t('rounding_round_title')}>
        <p>{t('rounding_round_p1')}</p>
        <p>{t('rounding_round_p2')}</p>
        <ul className="list-disc ps-5 mt-2 space-y-1">
            <li dangerouslySetInnerHTML={{ __html: t('rounding_round_li1')}} />
            <li dangerouslySetInnerHTML={{ __html: t('rounding_round_li2')}} />
        </ul>
        <p className="mt-2">{t('rounding_round_p3')}</p>
      </Section>
      
      <Section title={t('section_simulation_title')}>
        <p>{t('rounding_sim_p1')}</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <div>
            <label htmlFor="numberInput" className="block text-sm font-medium">
              {t('rounding_sim_num_label')}
            </label>
            <input
              type="text"
              id="numberInput"
              value={numberStr}
              onChange={(e) => setNumberStr(e.target.value)}
              className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary"
            />
          </div>
          <div>
            <label htmlFor="digitsInput" className="block text-sm font-medium">
              {t('rounding_sim_digits_label')}
            </label>
            <input
              type="number"
              id="digitsInput"
              value={digits}
              min="0"
              step="1"
              onChange={(e) => setDigits(parseInt(e.target.value, 10))}
              className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary"
            />
          </div>
        </div>
        <div className="mt-6 p-4 bg-primary-light dark:bg-blue-900 rounded-lg">
          <h4 className="font-bold text-lg text-primary-dark dark:text-primary-light">{t('rounding_sim_results_title')}</h4>
          <p className="mt-2 font-mono text-text-main dark:text-gray-200">{t('rounding_sim_rounded_val')} {rounded}</p>
          <p className="mt-1 font-mono text-text-main dark:text-gray-200">{t('rounding_sim_chopped_val')} {truncated}</p>
        </div>
      </Section>

      <Section title={t('rounding_prop_title')}>
        <p>{t('rounding_prop_p1')}</p>
        <h4 className="font-semibold mt-4">{t('rounding_prop_h4')}</h4>
        <p>{t('rounding_prop_p2')}</p>
        <ul className="list-disc ps-5 mt-2 font-mono" dir="ltr">
            <li>x' (x rounded) = 0.1235</li>
            <li>y' (y rounded) = 0.1234</li>
            <li>Result (exact) = 0.123456 - 0.123444 = 0.000012</li>
            <li>Result (computed) = 0.1235 - 0.1234 = 0.0001</li>
        </ul>
        <p className="mt-2">{t('rounding_prop_p3')}</p>
      </Section>
    </TopicContent>
  );
};

export default RoundingErrors;
