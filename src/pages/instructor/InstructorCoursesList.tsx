import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { Badge, Button, Card, Input } from '../../components/ui';
import { useCourses } from '../../context/CourseContext';
import { formatIDR } from '../../config/currency';
import { translateCategory, translateLevel } from '../../config/locale';

export const InstructorCoursesList: React.FC = () => {
  const navigate = useNavigate();
  const { instructorCourses, deleteInstructorCourse } = useCourses();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [actionNotice, setActionNotice] = useState('');

  const handleDeleteCourse = async (courseId: string, courseTitle: string, isArchived: boolean) => {
    const message = isArchived
      ? `Yakin ingin menghapus kursus "${courseTitle}"? Kursus yang memiliki peserta atau ulasan tidak dapat dihapus.`
      : `Yakin ingin membuang draf kursus "${courseTitle}"? Tindakan ini tidak dapat dibatalkan.`;
    if (!window.confirm(message)) {
      return;
    }
    setActionError('');
    setActionNotice('');
    setDeletingId(courseId);
    try {
      await deleteInstructorCourse(courseId);
      setActionNotice(`Draf "${courseTitle}" berhasil dihapus.`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal membuang draf.');
    } finally {
      setDeletingId(null);
    }
  };

  const filteredCourses = instructorCourses.filter((course) => {
    const matchesSearch =
      course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      course.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      selectedStatus === 'all' ||
      (selectedStatus === 'draft' && course.status === 'Draft') ||
      (selectedStatus === 'published' && course.status === 'Published') ||
      (selectedStatus === 'archived' && course.status === 'Archived') ||
      (selectedStatus === 'pending_review' && course.status === 'Pending review');
    return matchesSearch && matchesStatus;
  });

  const draftCount = instructorCourses.filter((c) => c.status === 'Draft').length;
  const pendingCount = instructorCourses.filter((c) => c.status === 'Pending review').length;
  const publishedCount = instructorCourses.filter((c) => c.status === 'Published').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black text-text-heading">Kursus & Materi</h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola kurikulum, modul, materi, dan status penerbitan kursusmu.
          </p>
        </div>
        <Button
          variant="orange"
          size="sm"
          onClick={() => navigate('/instructor/courses/new')}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Buat Kursus Baru
        </Button>
      </div>

      {(actionError || actionNotice) && (
        <div className="space-y-2">
          {actionError && (
            <p role="alert" className="rounded-xl border border-red/20 bg-red/5 p-3 text-sm text-red">
              {actionError}
            </p>
          )}
          {actionNotice && (
            <p role="status" className="rounded-xl border border-green/20 bg-green-tint p-3 text-sm text-green">
              {actionNotice}
            </p>
          )}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="flex items-center gap-4 p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-tint text-orange">
            <Clock className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Draf Kursus</p>
            <p className="mt-0.5 text-2xl font-black text-text-heading">{draftCount}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-4 p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-soft-blue text-blue">
            <Layers className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Menunggu Tinjauan</p>
            <p className="mt-0.5 text-2xl font-black text-text-heading">{pendingCount}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-4 p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-tint text-green">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Kursus Terbit</p>
            <p className="mt-0.5 text-2xl font-black text-text-heading">{publishedCount}</p>
          </div>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari kursus berdasarkan judul atau kategori..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-border bg-slate-50/50 py-2.5 pl-10 pr-4 text-sm focus:border-blue focus:bg-white focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { key: 'all', label: 'Semua' },
              { key: 'draft', label: 'Draf' },
              { key: 'pending_review', label: 'Menunggu' },
              { key: 'published', label: 'Terbit' },
              { key: 'archived', label: 'Diarsipkan' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSelectedStatus(tab.key)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                  selectedStatus === tab.key
                    ? 'bg-navy text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Course List */}
      <Card className="overflow-hidden">
        <div className="border-b border-border bg-slate-50/50 px-5 py-3.5">
          <h2 className="text-sm font-bold text-text-heading">
            Daftar Kursus ({filteredCourses.length})
          </h2>
        </div>
        <ul className="divide-y divide-border">
          {filteredCourses.map((course) => {
            const isDraft = course.status === 'Draft';
            const isArchived = course.status === 'Archived';
            const canDelete = isDraft || isArchived;
            const isDeleting = deletingId === course.id;

            return (
              <li
                key={course.id}
                className="flex flex-col gap-4 p-5 transition-colors hover:bg-slate-50/40 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-base font-bold text-text-heading">
                      {course.title}
                    </h3>
                    <Badge
                      variant={
                        course.status === 'Published'
                          ? 'active'
                          : course.status === 'Draft' || isArchived
                          ? 'draft'
                          : 'in-review'
                      }
                    >
                      {course.status === 'Published' ? 'Terbit'
                        : isDraft ? 'Draf'
                        : isArchived ? 'Diarsipkan'
                        : 'Menunggu Tinjauan'}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {translateCategory(course.category)} · {translateLevel(course.level)} ·{' '}
                    {course.duration} · {formatIDR(course.price)}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    type="button"
                    variant="navy"
                    size="sm"
                    onClick={() => navigate(`/instructor/courses/${course.id}`)}
                    leftIcon={<Upload className="h-3.5 w-3.5" />}
                  >
                    Kelola materi
                  </Button>

                  {canDelete && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isDeleting}
                      onClick={() => handleDeleteCourse(course.id, course.title, isArchived)}
                      className="text-red hover:bg-red/5 hover:border-red/30"
                      leftIcon={<Trash2 className="h-3.5 w-3.5 text-red" />}
                    >
                      {isDeleting ? 'Menghapus...' : isArchived ? 'Hapus kursus' : 'Buang draf'}
                    </Button>
                  )}
                </div>
              </li>
            );
          })}

          {filteredCourses.length === 0 && (
            <li className="px-5 py-12 text-center text-sm text-slate-500">
              <BookOpen className="mx-auto mb-2 h-8 w-8 text-slate-300" />
              {searchQuery || selectedStatus !== 'all'
                ? 'Tidak ada kursus yang sesuai dengan pencarian atau filter.'
                : 'Kamu belum memiliki kursus. Gunakan tombol "Buat Kursus Baru" untuk memulai.'}
            </li>
          )}
        </ul>
      </Card>
    </div>
  );
};
