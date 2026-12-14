
import React, { useState, useContext, useMemo, useEffect, useRef } from 'react';
import Modal from './Modal';
import { AppContext } from '../App';
import { QURAN_SURAHS } from '../constants';
import { AttendanceStatus, AbsenceReason, EvaluationType, PerformanceLevel, PeriodicReviewStatus, Evaluation, Student, Halaqa } from '../types';
import { translationMap } from '../utils/exportWord';
import { isSmartMatch } from '../utils/searchUtils';

interface EvaluationEditFormProps {
  initialEvaluation: Evaluation;
  student: Student;
  halaqa?: Halaqa;
  onClose: () => void;
  onSave: (updatedEvaluation: Evaluation) => void;
  onDelete: (evaluationId: number) => void;
}

const mapOldPerformanceToNew = (oldPerf?: string): PerformanceLevel | undefined => {
  if (!oldPerf) return undefined;
  const valid = Object.values(PerformanceLevel).includes(oldPerf as PerformanceLevel);
  if (valid) return oldPerf as PerformanceLevel;
  if (oldPerf === 'very_good') return PerformanceLevel.ONE_ERROR;
  if (oldPerf === 'good') return PerformanceLevel.THREE_ERRORS;
  if (oldPerf === 'did_not_memorize') return PerformanceLevel.MORE_THAN_FIVE_ERRORS;
  return undefined;
};

const EvaluationEditForm: React.FC<EvaluationEditFormProps> = ({
  initialEvaluation,
  student,
  halaqa,
  onClose,
  onSave,
  onDelete,
}) => {
  const context = useContext(AppContext);
  if (!context) return null;

  const [attendance, setAttendance] = useState<AttendanceStatus>(initialEvaluation.attendance);
  const [absenceReason, setAbsenceReason] = useState<AbsenceReason | undefined>(initialEvaluation.absenceReason);
  const [evaluationType, setEvaluationType] = useState<EvaluationType | undefined>(initialEvaluation.evaluationType);
  const [pages, setPages] = useState<number | ''>(initialEvaluation.pages ?? '');
  const [ayahRange, setAyahRange] = useState<string>(() => {
    if (initialEvaluation.fromAyah && initialEvaluation.toAyah) {
      return initialEvaluation.fromAyah === initialEvaluation.toAyah ? initialEvaluation.fromAyah.toString() : `${initialEvaluation.fromAyah}-${initialEvaluation.toAyah}`;
    }
    return initialEvaluation.fromAyah ? initialEvaluation.fromAyah.toString() : '';
  });
  const [selectedSurahs, setSelectedSurahs] = useState<string[]>(initialEvaluation.surahs ?? []);
  const [performance, setPerformance] = useState<PerformanceLevel | undefined>(mapOldPerformanceToNew(initialEvaluation.performance as string));
  const [periodicReview, setPeriodicReview] = useState<PeriodicReviewStatus | undefined>(initialEvaluation.periodicReview);
  const [notes, setNotes] = useState(initialEvaluation.notes ?? '');
  
  const [surahSearchTerm, setSurahSearchTerm] = useState('');
  const [isSurahOpen, setIsSurahOpen] = useState(false);
  
  const surahSearchInputRef = useRef<HTMLInputElement>(null); 
  const pagesInputRef = useRef<HTMLInputElement>(null);
  const ayahRangeInputRef = useRef<HTMLInputElement>(null);
  const notesTextAreaRef = useRef<HTMLTextAreaElement>(null);
  const absenceReasonBtnGroupRef = useRef<HTMLDivElement>(null);
  const evalTypeBtnGroupRef = useRef<HTMLDivElement>(null);
  const performanceBtnGroupRef = useRef<HTMLDivElement>(null);
  const periodicReviewBtnGroupRef = useRef<HTMLDivElement>(null);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Only attempt to scroll surah search input if dropdown is open and on mobile
    if (isSurahOpen && surahSearchInputRef.current && window.innerWidth < 768) {
        setTimeout(() => {
            surahSearchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            surahSearchInputRef.current?.focus();
        }, 250);
    }
  }, [isSurahOpen]);

  // Clear dependent fields when switching attendance
  useEffect(() => {
    if (attendance === AttendanceStatus.ABSENT) {
      setEvaluationType(undefined);
      setPages('');
      setAyahRange('');
      setSelectedSurahs([]);
      setPerformance(undefined);
      setPeriodicReview(undefined);
      // Scroll to absence reason if needed (only on mobile)
      if (window.innerWidth < 768 && absenceReasonBtnGroupRef.current) {
        setTimeout(() => absenceReasonBtnGroupRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250);
      }
    } else {
      setAbsenceReason(undefined);
      // Scroll to evaluation type if needed (only on mobile)
      if (window.innerWidth < 768 && evalTypeBtnGroupRef.current) {
        setTimeout(() => evalTypeBtnGroupRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250);
      }
    }
  }, [attendance]);

  useEffect(() => {
    if (evaluationType === EvaluationType.MEMORIZATION) {
      if (window.innerWidth < 768 && pagesInputRef.current) {
        setTimeout(() => pagesInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250);
      }
    } else if (evaluationType === EvaluationType.REVIEW) {
      if (window.innerWidth < 768 && notesTextAreaRef.current) {
        setTimeout(() => notesTextAreaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250);
      }
    }
  }, [evaluationType]);


  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    
    if (!attendance) return setError('الرجاء تحديد حالة الحضور.');
    if (attendance === AttendanceStatus.ABSENT && !absenceReason) return setError('الرجاء تحديد سبب الغياب.');
    if (attendance === AttendanceStatus.PRESENT) {
        if (!evaluationType) return setError('الرجاء تحديد نوع التقييم.');
        if (evaluationType === EvaluationType.MEMORIZATION) {
            if (!pages || Number(pages) <= 0) return setError('الرجاء إدخال عدد الصفحات.');
            if (selectedSurahs.length === 0) return setError('الرجاء اختيار سورة واحدة على الأقل.');
            if (!performance) return setError('الرجاء تحديد مستوى الأداء.');
        }
    }

    const range = ayahRange.split('-').map(n => parseInt(n.trim())).filter(n => !isNaN(n));
    // FIX: Sanitize object using any type to allow assigning null to optional fields
    const updated: any = {
      ...initialEvaluation,
      attendance,
      absenceReason: attendance === AttendanceStatus.ABSENT ? absenceReason : null,
      evaluationType: attendance === AttendanceStatus.PRESENT ? evaluationType : null,
      pages: (attendance === AttendanceStatus.PRESENT && evaluationType === EvaluationType.MEMORIZATION) ? Number(pages) : null,
      fromAyah: range[0] || null,
      toAyah: (range[1] || range[0]) || null,
      surahs: (attendance === AttendanceStatus.PRESENT && evaluationType === EvaluationType.MEMORIZATION) ? selectedSurahs : null,
      performance: (attendance === AttendanceStatus.PRESENT && evaluationType === EvaluationType.MEMORIZATION) ? performance : null,
      periodicReview: (attendance === AttendanceStatus.PRESENT) ? (periodicReview || null) : null,
      notes: notes || null,
      updatedAt: Date.now()
    };
    onSave(updated);
  };

  const handleInputFocus = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    if (window.innerWidth < 768) { // Only on mobile screens
        setTimeout(() => {
            e.target.scrollIntoView({ behavior: 'smooth', block: 'start' }); // Scroll to start (top)
        }, 250); // Increased timeout
    }
  };

  return (
    <Modal title={`تعديل تقييم: ${student.name}`} onClose={onClose} hideDefaultCloseButton={true}>
      <form onSubmit={handleSave} className="flex flex-col gap-5 min-h-[400px]">
        {error && <div className="bg-red-50 text-red-700 p-3 rounded-lg border-r-4 border-red-500 text-sm animate-fade-in">{error}</div>}

        <div className="flex justify-between items-center bg-gray-50 p-3 rounded-lg dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600">
            <span className="text-xs font-bold text-gray-500">الأسبوع: <span className="text-green-700 dark:text-green-400">{initialEvaluation.weekNumber}</span></span>
            <span className="text-[10px] text-gray-400 font-medium">{halaqa?.name}</span>
        </div>

        {/* الحضور - دائما مرئي */}
        <div className="space-y-2">
          <label className="text-[11px] font-bold text-gray-600 dark:text-gray-400">حالة الحضور:</label>
          <div className="flex gap-2">
            <button type="button" onClick={() => setAttendance(AttendanceStatus.PRESENT)} className={`flex-1 py-3 rounded-xl font-bold border-2 transition-all flex items-center justify-center gap-2 ${attendance === AttendanceStatus.PRESENT ? 'bg-green-50 border-green-600 text-green-800 shadow-sm' : 'bg-white border-gray-100 dark:bg-gray-700 dark:border-gray-600'}`}>
              <span className="text-lg">✅</span> حاضر
            </button>
            <button type="button" onClick={() => setAttendance(AttendanceStatus.ABSENT)} className={`flex-1 py-3 rounded-xl font-bold border-2 transition-all flex items-center justify-center gap-2 ${attendance === AttendanceStatus.ABSENT ? 'bg-red-50 border-red-600 text-red-800 shadow-sm' : 'bg-white border-gray-100 dark:bg-gray-700 dark:border-gray-600'}`}>
              <span className="text-lg">🚫</span> غائب
            </button>
          </div>
        </div>

        {/* الحقول المتغيرة بناء على الحضور */}
        <div className="flex-grow">
          {attendance === AttendanceStatus.ABSENT ? (
            <div ref={absenceReasonBtnGroupRef} className="animate-fade-in space-y-3">
              <label className="text-[11px] font-bold text-gray-600 dark:text-gray-400">سبب الغياب:</label>
              <div className="flex gap-2">
                  <button type="button" onClick={() => setAbsenceReason(AbsenceReason.WITH_EXCUSE)} className={`flex-1 py-2 rounded-lg text-sm font-bold border-2 transition-all ${absenceReason === AbsenceReason.WITH_EXCUSE ? 'bg-yellow-50 border-yellow-500 text-yellow-800' : 'bg-gray-50 border-transparent dark:bg-gray-700 dark:text-gray-300'}`}>بعذر</button>
                  <button type="button" onClick={() => setAbsenceReason(AbsenceReason.WITHOUT_EXCUSE)} className={`flex-1 py-2 rounded-lg text-sm font-bold border-2 transition-all ${absenceReason === AbsenceReason.WITHOUT_EXCUSE ? 'bg-gray-100 border-gray-400 text-gray-700' : 'bg-gray-50 border-transparent dark:bg-gray-700 dark:text-gray-300'}`}>بدون عذر</button>
              </div>
            </div>
          ) : (
            <div className="space-y-4 animate-fade-in">
              <div ref={evalTypeBtnGroupRef} className="space-y-2">
                  <label className="text-[11px] font-bold text-gray-600 dark:text-gray-400">نوع الإنجاز:</label>
                  <div className="flex gap-2">
                      <button type="button" onClick={() => setEvaluationType(EvaluationType.MEMORIZATION)} className={`flex-1 py-2 rounded-lg text-sm font-bold border-2 transition-all ${evaluationType === EvaluationType.MEMORIZATION ? 'bg-green-50 border-green-500 text-green-800' : 'bg-gray-50 border-transparent dark:bg-gray-700 dark:text-gray-300'}`}>حفظ جديد</button>
                      <button type="button" onClick={() => setEvaluationType(EvaluationType.REVIEW)} className={`flex-1 py-2 rounded-lg text-sm font-bold border-2 transition-all ${evaluationType === EvaluationType.REVIEW ? 'bg-blue-50 border-blue-500 text-blue-800' : 'bg-gray-50 border-transparent dark:bg-gray-700 dark:text-gray-300'}`}>مراجعة</button>
                  </div>
              </div>

              {evaluationType === EvaluationType.MEMORIZATION && (
                  <div className="space-y-4 animate-fade-in">
                      <div className="grid grid-cols-2 gap-3">
                          <div><label className="text-[10px] text-gray-400">الصفحات</label><input ref={pagesInputRef} type="number" min="1" value={pages} onChange={e => setPages(e.target.value === '' ? '' : Number(e.target.value))} className="input-style text-center py-2 text-sm font-bold" onFocus={handleInputFocus}/></div>
                          <div><label className="text-[10px] text-gray-400">الآيات</label><input ref={ayahRangeInputRef} type="text" value={ayahRange} onChange={e => setAyahRange(e.target.value)} className="input-style text-center py-2 text-sm" placeholder="مثلاً: 1-15" onFocus={handleInputFocus}/></div>
                      </div>
                      <div className="relative">
                          <label className="text-[10px] text-gray-400">السور</label>
                          <button type="button" onClick={() => setIsSurahOpen(!isSurahOpen)} className="dropdown-button py-2 text-xs font-bold">{selectedSurahs.length > 0 ? `مختار: ${selectedSurahs.length} سور` : 'اختر السور...'}</button>
                          {isSurahOpen && (
                              <div 
                                className="absolute z-50 w-full mt-1 bg-white shadow-2xl border rounded-lg dark:bg-gray-800 p-2 animate-fade-in ring-1 ring-black ring-opacity-5 flex flex-col"
                              >
                                  <div className="mb-2 pb-2 border-b dark:border-gray-600 flex justify-between items-center">
                                      <span className="text-[9px] font-bold text-gray-400">تحديد السور</span>
                                      <button 
                                        type="button" 
                                        onClick={() => setIsSurahOpen(false)}
                                        className="px-3 py-1.5 bg-green-600 text-white text-[10px] font-bold rounded-lg hover:bg-green-700 flex items-center gap-1 shadow-sm active:scale-95 transition-all"
                                      >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                        </svg>
                                        تم
                                      </button>
                                  </div>
                                  <input ref={surahSearchInputRef} type="text" placeholder="بحث سريع..." value={surahSearchTerm} onChange={e => setSurahSearchTerm(e.target.value)} className="w-full p-2 border-b text-[10px] mb-2 dark:bg-gray-700 dark:border-gray-600 focus:ring-0 focus:border-green-500" onFocus={handleInputFocus}/>
                                  <div className="max-h-40 overflow-auto">
                                      {QURAN_SURAHS.filter(s => isSmartMatch(s, surahSearchTerm)).map(s => (
                                          <label key={s} className="flex items-center p-2 hover:bg-green-50 dark:hover:bg-green-900/20 rounded cursor-pointer transition-colors">
                                              <input type="checkbox" checked={selectedSurahs.includes(s)} onChange={() => setSelectedSurahs(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s])} className="ml-2 h-3.5 w-3.5 text-green-600 rounded border-gray-300" />
                                              <span className="text-[11px] dark:text-gray-300 font-medium">{s}</span>
                                          </label>
                                      ))}
                                  </div>
                              </div>
                          )}
                      </div>
                      <div ref={performanceBtnGroupRef} className="space-y-2">
                          <label className="text-[10px] text-gray-400">مستوى الحفظ والأداء:</label>
                          <div className="grid grid-cols-2 gap-2">
                              {Object.values(PerformanceLevel).map(l => (
                                  <button key={l} type="button" onClick={() => setPerformance(l)} className={`py-2 px-1 rounded-lg text-[10px] font-bold border-2 transition-all ${performance === l ? 'bg-green-600 text-white border-green-700 shadow-sm' : 'bg-gray-50 dark:bg-gray-700 border-transparent dark:text-gray-300'}`}>{translationMap[l]}</button>
                              ))}
                          </div>
                      </div>
                      <div ref={periodicReviewBtnGroupRef} className="space-y-2">
                        <label className="text-[10px] text-gray-400">المراجعة الدورية:</label>
                        <div className="grid grid-cols-3 gap-2">
                            {Object.values(PeriodicReviewStatus).map(s => (
                                <button
                                    key={s}
                                    type="button"
                                    onClick={() => setPeriodicReview(s)}
                                    className={`py-2 px-1 rounded-lg text-[10px] font-bold border-2 transition-all ${periodicReview === s ? 'bg-blue-600 text-white border-blue-700 shadow-sm' : 'bg-gray-50 dark:bg-gray-700 border-transparent dark:text-gray-300'}`}
                                >
                                    {translationMap[s]}
                                </button>
                            ))}
                        </div>
                      </div>
                  </div>
              )}
            </div>
          )}
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-bold text-gray-600 dark:text-gray-400">ملاحظات إضافية:</label>
          <textarea ref={notesTextAreaRef} value={notes} onChange={e => setNotes(e.target.value)} className="input-style h-20 text-xs py-2" placeholder="اكتب أي ملاحظات تتعلق بالطالب هنا..." onFocus={handleInputFocus}/>
        </div>

        {/* أزرار التحكم - دائماً في الأسفل ومستقلة */}
        <div className="flex flex-col gap-2 pt-5 border-t dark:border-gray-700 mt-2">
          <button type="submit" className="w-full py-3.5 bg-green-700 text-white rounded-2xl font-bold shadow-lg hover:bg-green-800 active:scale-95 transition-all flex items-center justify-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
            حفظ التغييرات
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="flex-1 py-3 bg-gray-100 text-gray-600 rounded-xl font-bold dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 transition-colors">إلغاء</button>
            <button type="button" onClick={() => { if(window.confirm('هل أنت متأكد من حذف هذا التقييم؟')) onDelete(initialEvaluation.id); }} className="px-5 py-3 bg-red-50 text-red-600 rounded-xl font-bold hover:bg-red-100 dark:bg-red-900/20 transition-all">حذف</button>
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default EvaluationEditForm;
