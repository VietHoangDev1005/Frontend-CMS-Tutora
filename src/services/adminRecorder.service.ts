import axios from 'axios';
import { getCurrentUser } from './auth.service';

const API_BASE_URL = (import.meta.env.VITE_BACKEND_URL || 'http://localhost:5166') + '/api';

const api = axios.create({
    baseURL: API_BASE_URL,
});

api.interceptors.request.use(
    (config) => {
        const user = getCurrentUser();
        if (user?.accessToken) {
            config.headers.Authorization = `Bearer ${user.accessToken}`;
        }
        return config;
    },
    (error) => Promise.reject(error),
);

/** Một buổi ghi âm từ app gia sư (BE: AdminRecorderLessonItem). */
export interface AdminRecordingItem {
    lessonId: string;
    tutorId: string;
    tutorName?: string | null;
    tutorPhone?: string | null;
    studentName?: string | null;
    subject?: string | null;
    startedAt?: string | null;
    durationSec: number;
    status: string;
    deliveryStatus?: string | null;
    /** Còn file nghe được (đã ghép, chưa bị xoá theo hạn 90 ngày). */
    audioAvailable: boolean;
    audioExpiresAt?: string | null;
    aiFeedbackCount: number;
}

export interface AdminRecordingPage {
    items: AdminRecordingItem[];
    total: number;
}

export interface AdminRecordingFilters {
    search?: string;
    onlyWithAudio?: boolean;
    page?: number;
    pageSize?: number;
}

/** Danh sách buổi ghi âm, mới nhất trước. Chỉ tài khoản Admin gọi được. */
export const getRecordingsForAdmin = async (
    filters: AdminRecordingFilters = {},
): Promise<AdminRecordingPage> => {
    const { data } = await api.get('/admin/recorder/lessons', {
        params: {
            search: filters.search?.trim() || undefined,
            onlyWithAudio: filters.onlyWithAudio || undefined,
            page: filters.page ?? 1,
            pageSize: filters.pageSize ?? 20,
        },
    });
    const content = data?.content ?? data;
    return { items: content?.items ?? [], total: content?.total ?? 0 };
};

/**
 * Link nghe có hạn 10 phút. BE ghi log mỗi lần cấp link (admin nào, buổi nào),
 * nên chỉ gọi khi admin thật sự bấm nghe.
 */
export const getRecordingAudioUrl = async (
    lessonId: string,
): Promise<{ url: string; expiresAt: string }> => {
    const { data } = await api.get(`/admin/recorder/lessons/${lessonId}/audio`);
    const content = data?.content ?? data;
    return { url: content?.url ?? '', expiresAt: content?.expiresAt ?? '' };
};
