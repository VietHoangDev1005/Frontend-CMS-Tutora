import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import {
    getRecordingAudioUrl,
    getRecordingsForAdmin,
    type AdminRecordingItem,
} from '../../services/adminRecorder.service';
import { DataTable, PageContainer, SectionCard, StatusBadge } from '../../components/shared';
import type { DataTableColumn, StatusVariant } from '../../components/shared';
import { ADMIN_PAGE_SIZE } from '@/constants/pagination';
import { apiErrorMessage } from '../../utils/apiError';

const PAGE_SIZE = ADMIN_PAGE_SIZE;

const STATUS: Record<string, { label: string; variant: StatusVariant }> = {
    recording: { label: 'Đang ghi', variant: 'info' },
    uploading: { label: 'Đang tải lên', variant: 'info' },
    processing: { label: 'AI đang xử lý', variant: 'info' },
    awaiting_approval: { label: 'Chờ gia sư duyệt', variant: 'warning' },
    sent: { label: 'Đã gửi', variant: 'success' },
    failed: { label: 'Lỗi', variant: 'error' },
};

const formatDateTime = (value?: string | null) => {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? '—'
        : date.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const formatDuration = (sec: number) => {
    if (!sec) return '—';
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
};

/**
 * Bản ghi âm từ app gia sư — chỉ admin. Nghe để đối chiếu báo cáo AI và xử lý khiếu nại.
 * Link nghe do BE cấp, hết hạn sau 10 phút và mỗi lần cấp đều được ghi log.
 * Audio tự xoá 90 ngày sau khi ghi.
 */
const AdminRecordingsPage: React.FC = () => {
    const [items, setItems] = useState<AdminRecordingItem[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [onlyWithAudio, setOnlyWithAudio] = useState(false);
    const [playing, setPlaying] = useState<{ lessonId: string; url: string } | null>(null);
    const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);

    const [reloadKey, setReloadKey] = useState(0);

    // Tải trong effect, chỉ set state trong callback bất đồng bộ (react-hooks/set-state-in-effect).
    // Trạng thái "đang tải" được bật ở chỗ đổi bộ lọc / trang / làm mới.
    useEffect(() => {
        let cancelled = false;
        getRecordingsForAdmin({ search, onlyWithAudio, page, pageSize: PAGE_SIZE })
            .then((result) => {
                if (cancelled) return;
                setItems(result.items);
                setTotal(result.total);
            })
            .catch((error: unknown) => {
                if (!cancelled) toast.error(apiErrorMessage(error, 'Không tải được danh sách bản ghi.'));
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [search, onlyWithAudio, page, reloadKey]);

    const reload = () => {
        setLoading(true);
        setReloadKey((k) => k + 1);
    };

    const changePage = (next: number) => {
        setLoading(true);
        setPage(next);
    };

    const handleListen = useCallback(async (record: AdminRecordingItem) => {
        try {
            setLoadingAudioId(record.lessonId);
            const { url } = await getRecordingAudioUrl(record.lessonId);
            setPlaying({ lessonId: record.lessonId, url });
        } catch (error) {
            toast.error(apiErrorMessage(error, 'Không lấy được link nghe.'));
        } finally {
            setLoadingAudioId(null);
        }
    }, []);

    const columns = useMemo<DataTableColumn<AdminRecordingItem>[]>(() => [
        {
            key: 'tutor',
            title: 'Gia sư',
            render: (r) => (
                <div className="admin-ui-entity">
                    <span className="admin-ui-entity-primary">{r.tutorName || '—'}</span>
                    {r.tutorPhone && <span className="admin-ui-entity-secondary">{r.tutorPhone}</span>}
                </div>
            ),
            minWidth: 180,
        },
        {
            key: 'student',
            title: 'Học sinh',
            render: (r) => (
                <div className="admin-ui-entity">
                    <span className="admin-ui-entity-primary">{r.studentName || '—'}</span>
                    {r.subject && <span className="admin-ui-entity-secondary">{r.subject}</span>}
                </div>
            ),
            minWidth: 160,
        },
        {
            key: 'startedAt',
            title: 'Ghi lúc',
            render: (r) => (
                <div className="admin-ui-entity">
                    <span className="admin-ui-entity-primary">{formatDateTime(r.startedAt)}</span>
                    <span className="admin-ui-entity-secondary">Thời lượng {formatDuration(r.durationSec)}</span>
                </div>
            ),
            minWidth: 170,
        },
        {
            key: 'status',
            title: 'Trạng thái',
            render: (r) => {
                const s = STATUS[r.status] ?? { label: r.status, variant: 'neutral' as StatusVariant };
                return <StatusBadge variant={s.variant}>{s.label}</StatusBadge>;
            },
            minWidth: 140,
        },
        {
            key: 'feedback',
            title: 'Báo AI sai',
            render: (r) =>
                r.aiFeedbackCount > 0
                    ? <StatusBadge variant="error">{r.aiFeedbackCount} lượt</StatusBadge>
                    : <span className="admin-ui-table-meta">—</span>,
            minWidth: 110,
        },
        {
            key: 'audio',
            title: 'Bản ghi',
            render: (r) => {
                if (!r.audioAvailable) {
                    return <span className="admin-ui-table-meta">Không còn file</span>;
                }
                if (playing?.lessonId === r.lessonId) {
                    return (
                        <div className="admin-ui-entity">
                            <audio controls autoPlay src={playing.url} style={{ width: 240 }} />
                            <span className="admin-ui-entity-secondary">Link hết hạn sau 10 phút</span>
                        </div>
                    );
                }
                return (
                    <div className="admin-ui-entity">
                        <button
                            type="button"
                            className="admin-ui-button admin-ui-button-secondary"
                            disabled={loadingAudioId === r.lessonId}
                            onClick={() => void handleListen(r)}
                        >
                            <span className="material-symbols-outlined">play_arrow</span>
                            {loadingAudioId === r.lessonId ? 'Đang mở…' : 'Nghe'}
                        </button>
                        <span className="admin-ui-entity-secondary">Xoá lúc {formatDateTime(r.audioExpiresAt)}</span>
                    </div>
                );
            },
            minWidth: 260,
        },
    ], [playing, loadingAudioId, handleListen]);

    const submitSearch = (event: React.FormEvent) => {
        event.preventDefault();
        setLoading(true);
        setPage(1);
        setSearch(searchInput);
    };

    return (
        <PageContainer
            eyebrow="Vận hành"
            eyebrowInfo="Bản ghi âm buổi học từ app gia sư. Chỉ admin nghe được, mỗi lần nghe đều được ghi log. Audio tự xoá sau 90 ngày."
            title="Bản ghi âm"
            maxWidth="wide"
            headerAction={
                <div className="admin-ui-actions">
                    <span className="admin-ui-code-chip">{total.toLocaleString('vi-VN')} buổi</span>
                    <button
                        type="button"
                        className="admin-ui-button admin-ui-button-secondary"
                        onClick={reload}
                    >
                        <span className="material-symbols-outlined">refresh</span>
                        Làm mới
                    </button>
                </div>
            }
        >
            <SectionCard footer={`Hiển thị ${items.length} / ${total.toLocaleString('vi-VN')} buổi`}>
                <form className="admin-ui-toolbar" onSubmit={submitSearch} style={{ gap: 12, flexWrap: 'wrap' }}>
                    <div className="admin-ui-search">
                        <span className="material-symbols-outlined admin-ui-search-icon">search</span>
                        <input
                            type="search"
                            className="admin-ui-search-input"
                            placeholder="Tên / SĐT gia sư hoặc tên học sinh"
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                        />
                    </div>
                    <button type="submit" className="admin-ui-button admin-ui-button-secondary">
                        <span className="material-symbols-outlined">search</span>
                        Tìm
                    </button>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <input
                            type="checkbox"
                            checked={onlyWithAudio}
                            onChange={(e) => {
                                setLoading(true);
                                setPage(1);
                                setOnlyWithAudio(e.target.checked);
                            }}
                        />
                        Chỉ buổi còn file nghe được
                    </label>
                </form>
                <DataTable<AdminRecordingItem>
                    columns={columns}
                    data={items}
                    rowKey="lessonId"
                    loading={loading}
                    loadingText="Đang tải danh sách bản ghi..."
                    emptyText="Chưa có bản ghi nào khớp bộ lọc"
                    emptyIcon={
                        <span className="material-symbols-outlined" style={{ fontSize: 48, color: '#94a3b8' }}>
                            mic
                        </span>
                    }
                    tableLabel="Danh sách bản ghi âm"
                    pagination={{ current: page, pageSize: PAGE_SIZE, total, onChange: changePage }}
                    minWidth={1100}
                    variant="embedded"
                    density="compact"
                    adaptive
                />
            </SectionCard>
        </PageContainer>
    );
};

export default AdminRecordingsPage;
