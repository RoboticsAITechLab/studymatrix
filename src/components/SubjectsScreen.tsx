import React, { useState } from 'react';
import { Subject, TimetableSlot } from '../types';
import { storageService } from '../services/storageService';
import { SubjectPalette } from '../theme/designSystem';
import { Plus, BookOpen, User, Edit3, Trash2, X, Tag } from 'lucide-react';

interface SubjectsScreenProps {
  subjects: Subject[];
  slots: TimetableSlot[];
  onRefresh: () => void;
}

export const SubjectsScreen: React.FC<SubjectsScreenProps> = ({ subjects, slots, onRefresh }) => {
  const [isBottomSheetOpen, setIsBottomSheetOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);

  // Form State
  const [formName, setFormName] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formTeacher, setFormTeacher] = useState('');
  const [formColor, setFormColor] = useState('#6366F1');

  const openAddSubject = () => {
    setEditingSubject(null);
    setFormName('');
    setFormCode('');
    setFormTeacher('');
    setFormColor(SubjectPalette[0].hex);
    setIsBottomSheetOpen(true);
  };

  const openEditSubject = (subject: Subject) => {
    setEditingSubject(subject);
    setFormName(subject.name);
    setFormCode(subject.code || '');
    setFormTeacher(subject.teacherName);
    setFormColor(subject.colorCode);
    setIsBottomSheetOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    if (editingSubject) {
      storageService.updateSubject({
        ...editingSubject,
        name: formName.trim(),
        code: formCode.trim() || undefined,
        teacherName: formTeacher.trim() || 'Staff',
        colorCode: formColor,
      });
    } else {
      storageService.addSubject({
        name: formName.trim(),
        code: formCode.trim() || undefined,
        teacherName: formTeacher.trim() || 'Staff',
        colorCode: formColor,
      });
    }

    setIsBottomSheetOpen(false);
    onRefresh();
  };

  const handleDelete = (id: string) => {
    if (confirm('Delete this subject? Associated slots will remain but appear unassigned.')) {
      storageService.deleteSubject(id);
      onRefresh();
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-900 p-4 pb-24 overflow-y-auto">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800 dark:text-white">Subjects & Courses</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {subjects.length} enrolled courses
          </p>
        </div>
        <button
          onClick={openAddSubject}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 text-white font-semibold text-xs shadow-md shadow-indigo-500/20 active:scale-95 transition-transform"
        >
          <Plus className="w-4 h-4" />
          <span>Add Course</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {subjects.map(subject => {
          const slotCount = slots.filter(s => s.subjectId === subject.id).length;

          return (
            <div
              key={subject.id}
              className="bg-white dark:bg-slate-800/90 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-700/60 shadow-sm relative overflow-hidden"
            >
              <div
                className="absolute left-0 top-0 bottom-0 w-2"
                style={{ backgroundColor: subject.colorCode }}
              />

              <div className="pl-2">
                <div className="flex items-center justify-between mb-2">
                  <span
                    className="text-[10px] font-bold px-2.5 py-0.5 rounded-full text-white uppercase tracking-wider"
                    style={{ backgroundColor: subject.colorCode }}
                  >
                    {subject.code || 'COURSE'}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditSubject(subject)}
                      className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(subject.id)}
                      className="p-1.5 text-rose-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="text-base font-bold text-slate-800 dark:text-white mb-1">
                  {subject.name}
                </h3>

                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mt-3 pt-2 border-t border-slate-100 dark:border-slate-700/50">
                  <div className="flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-indigo-500" />
                    <span>{subject.teacherName || 'Instructor'}</span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded-md text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    <BookOpen className="w-3 h-3" />
                    <span>{slotCount} Slots/Wk</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Sheet for Subjects */}
      {isBottomSheetOpen && (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm flex justify-center items-end animate-in fade-in">
          <div className="w-full max-w-lg bg-white dark:bg-slate-800 rounded-t-3xl p-6 shadow-2xl border-t border-slate-200 dark:border-slate-700 animate-in slide-in-from-bottom">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-800 dark:text-white">
                {editingSubject ? 'Edit Subject' : 'Add New Subject'}
              </h3>
              <button
                onClick={() => setIsBottomSheetOpen(false)}
                className="p-2 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Subject Title</label>
                <input
                  type="text"
                  placeholder="e.g. Advanced Calculus"
                  value={formName}
                  onChange={e => setFormName(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white font-medium text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Course Code</label>
                  <input
                    type="text"
                    placeholder="MATH301"
                    value={formCode}
                    onChange={e => setFormCode(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Instructor</label>
                  <input
                    type="text"
                    placeholder="Prof. Smith"
                    value={formTeacher}
                    onChange={e => setFormTeacher(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white"
                  />
                </div>
              </div>

              {/* Color Code Palette */}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Theme Color</label>
                <div className="flex flex-wrap gap-2">
                  {SubjectPalette.map(color => (
                    <button
                      type="button"
                      key={color.hex}
                      onClick={() => setFormColor(color.hex)}
                      className={`w-8 h-8 rounded-full transition-transform ${
                        formColor === color.hex ? 'scale-125 ring-2 ring-indigo-500 ring-offset-2' : ''
                      }`}
                      style={{ backgroundColor: color.hex }}
                      title={color.name}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-12 mt-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md shadow-indigo-500/30"
              >
                {editingSubject ? 'Save Changes' : 'Create Course'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
