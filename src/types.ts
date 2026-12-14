export interface SkatelineUser {
  id: string;
  name: string;
  email: string;
  role: 'owner' | 'admin' | 'member';
  status: 'active' | 'suspended';
  profile: {
    sport: 'inline' | 'aggressive' | 'hockey' | 'freestyle';
    level: 'beginner' | 'intermediate' | 'advanced';
    xp: number;
    streak: number;
    badges: string[];
  };
  plan?: {
    id: string;
    name: string;
    status: 'pending' | 'approved' | 'rejected';
    updated_at: string;
  };
  created_at: string;
}

export interface Lesson {
  id: string;
  title: string;
  description: string;
  category: 'balance' | 'jump' | 'speed' | 'hockey' | 'freestyle';
  level: 'beginner' | 'intermediate' | 'advanced';
  duration: string;
  video_url: string;
  thumbnail: string;
  xp_reward: number;
  created_at: string;
}

export interface Challenge {
  id: string;
  title: string;
  description: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  xp_reward: number;
  participants_count: number;
  deadline: string;
  image_url: string;
  created_at: string;
}

export interface Submission {
  id: string;
  challenge_id: string;
  user_id: string;
  user_name: string;
  video_url: string;
  status: 'pending' | 'approved' | 'needs_revision';
  feedback?: string;
  created_at: string;
}

export interface PurchaseRequest {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  plan_id: string;
  plan_name: string;
  amount: number;
  currency: string;
  status: 'pending' | 'approved' | 'rejected';
  note?: string;
  created_at: string;
}

export interface ContentItem {
  id: string;
  kind: 'text' | 'image' | 'video';
  title: string;
  body: string;
  mediaPath?: string;
  mediaUrl?: string;
  status: 'draft' | 'published';
  created_at: string;
}

export const CATEGORY_LABELS: Record<string, string> = {
  balance: 'تعادل',
  jump: 'پرش',
  speed: 'سرعت',
  hockey: 'هاکی',
  freestyle: 'نمایش'
};

export const LEVEL_LABELS: Record<string, string> = {
  beginner: 'مبتدی',
  intermediate: 'متوسط',
  advanced: 'پیشرفته'
};

export const SPORT_LABELS: Record<string, string> = {
  inline: 'اینلاین عمومی',
  aggressive: 'اگرسیو',
  hockey: 'هاکی روی اسکیت',
  freestyle: 'فری‌استایل / نمایشی'
};

export const STATUS_LABELS: Record<string, string> = {
  active: 'فعال',
  suspended: 'مسدود شده',
  pending: 'در انتظار',
  approved: 'تأیید شده',
  rejected: 'رد شده',
  needs_revision: 'نیازمند اصلاح',
  draft: 'پیش‌نویس',
  published: 'منتشر شده'
};
